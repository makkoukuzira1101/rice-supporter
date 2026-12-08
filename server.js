const { createHash, timingSafeEqual } = require("node:crypto");
const { readFile } = require("node:fs/promises");
const { createServer } = require("node:http");
const { join } = require("node:path");

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_REQUEST_BYTES = 4 * 1024 * 1024 + 32 * 1024;
const STATIC_FILES = new Map([
	["/", ["index.html", "text/html"]],
	["/index.html", ["index.html", "text/html"]],
	["/style.css", ["style.css", "text/css"]],
	["/script.js", ["script.js", "text/javascript"]],
]);

function json(response, status, payload) {
	response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
	response.end(JSON.stringify(payload));
}

async function readRequest(request) {
	const chunks = [];
	let size = 0;
	for await (const chunk of request.iterator({ destroyOnReturn: false })) {
		size += chunk.length;
		if (size > MAX_REQUEST_BYTES) {
			return undefined;
		}
		chunks.push(chunk);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function consultationContent(body) {
	if (typeof body?.question !== "string" || !Array.isArray(body.images)) {
		return null;
	}
	const question = body.question.trim();
	if (question.length > 4000 || body.images.length > 3 || (!question && !body.images.length)) {
		return null;
	}
	const content = [{ type: "input_text", text: question || "この写真について、稲作の観点から説明してください。" }];
	let imageBytes = 0;
	for (const image of body.images) {
		const prefix = typeof image === "string" && /^data:image\/(jpeg|png|webp);base64,/.exec(image);
		if (!prefix) return null;
		const encoded = image.slice(prefix[0].length);
		const decoded = Buffer.from(encoded, "base64");
		imageBytes += decoded.length;
		if (!decoded.length || imageBytes > MAX_IMAGE_BYTES || decoded.toString("base64") !== encoded) return null;
		content.push({ type: "input_image", image_url: image, detail: "auto" });
	}
	return content;
}

const hash = (value) => createHash("sha256").update(value).digest();

function createApp({ apiKey, accessCode, origin, model = "gpt-5.4-mini", requestOpenAI = fetch }) {
	if (apiKey && !/^[0-9a-f]{64}$/i.test(accessCode ?? "")) {
		throw new Error("設定済みのAPIキーを使うには、APP_ACCESS_CODEに64桁の16進数を設定してください。");
	}
	const expectedAuthorization = accessCode && hash(`Bearer ${accessCode}`);
	let windowEnd = 0;
	let requests = 0;
	let pending = 0;

	async function consult(request, response) {
		response.setHeader("Vary", "Origin");
		if (request.headers.origin !== origin) {
			return json(response, 403, { error: "このサイトからの相談は許可されていません。" });
		}
		response.setHeader("Access-Control-Allow-Origin", origin);
		if (request.method === "OPTIONS") {
			response.writeHead(204, {
				"Access-Control-Allow-Methods": "POST",
				"Access-Control-Allow-Headers": "Authorization, Content-Type",
			});
			return response.end();
		}
		if (request.method !== "POST") {
			response.setHeader("Allow", "POST, OPTIONS");
			return json(response, 405, { error: "この操作は利用できません。" });
		}
		if (!apiKey) {
			return json(response, 503, { error: "AI相談サーバーの設定が完了していません。" });
		}
		if (!timingSafeEqual(hash(request.headers.authorization ?? ""), expectedAuthorization)) {
			return json(response, 401, { error: "AI相談の利用コードを確認してください。" });
		}
		if (request.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
			return json(response, 415, { error: "相談の送信形式を確認してください。" });
		}

		let body;
		try {
			body = await readRequest(request);
		} catch {
			return json(response, 400, { error: "相談の送信内容を読み取れませんでした。" });
		}
		if (body === undefined) {
			response.setHeader("Connection", "close");
			return json(response, 413, { error: "写真は合計3 MBまでにしてください。" });
		}
		const content = consultationContent(body);
		if (!content) {
			return json(response, 400, { error: "質問は4000文字まで、写真は3枚かつ合計3 MBまでです。" });
		}
		const now = Date.now();
		if (now >= windowEnd) {
			windowEnd = now + 60_000;
			requests = 0;
		}
		if (requests >= 12 || pending >= 2) {
			return json(response, 429, { error: "相談が混み合っています。少し待ってからお試しください。" });
		}
		requests += 1;
		pending += 1;
		try {
			const upstream = await requestOpenAI("https://api.openai.com/v1/responses", {
				method: "POST",
				redirect: "error",
				signal: AbortSignal.timeout(30_000),
				headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
				body: JSON.stringify({
					model,
					store: false,
					max_output_tokens: 700,
					instructions: "稲作について平易な日本語で答えてください。写真だけで判断できないことは断定せず、確認方法を案内してください。",
					input: [{ role: "user", content }],
				}),
			});
			if (!upstream.ok) {
				console.error("OpenAI consultation request failed", upstream.status);
				await upstream.body?.cancel();
				throw new Error("OpenAI request failed");
			}
			const result = await upstream.json();
			const answer = result.output?.filter((item) => item.type === "message")
				.flatMap((item) => item.content ?? [])
				.map((part) => part.type === "output_text" ? part.text : part.type === "refusal" ? part.refusal : "")
				.filter(Boolean).join("\n").trim();
			if (!answer) throw new Error("OpenAI response was empty");
			return json(response, 200, { answer });
		} catch {
			return json(response, 502, { error: "AIの回答を受け取れませんでした。時間をおいて再度お試しください。" });
		} finally {
			pending -= 1;
		}
	}

	return createServer({ requestTimeout: 30_000 }, async (request, response) => {
		response.setHeader("X-Content-Type-Options", "nosniff");
		const path = request.url.split("?", 1)[0];
		if (path === "/api/consultation") return consult(request, response);
		const asset = STATIC_FILES.get(path);
		if (!asset || !["GET", "HEAD"].includes(request.method)) {
			return json(response, 404, { error: "ページが見つかりません。" });
		}
		try {
			const [name, type] = asset;
			const data = await readFile(join(__dirname, name));
			response.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
			response.end(request.method === "HEAD" ? undefined : data);
		} catch {
			return json(response, 500, { error: "ページを読み込めませんでした。" });
		}
	});
}

if (require.main === module) {
	const port = Number(process.env.PORT || 3000);
	const origin = process.env.APP_ALLOWED_ORIGIN || `http://localhost:${port}`;
	const allowed = new URL(origin);
	if (allowed.origin !== origin || (allowed.protocol !== "https:" && allowed.hostname !== "localhost")) {
		throw new Error("APP_ALLOWED_ORIGINには公開サイトのHTTPSオリジンを設定してください。");
	}
	createApp({
		apiKey: process.env.OPENAI_API_KEY,
		accessCode: process.env.APP_ACCESS_CODE,
		origin,
		model: process.env.OPENAI_MODEL || undefined,
	}).listen(port, process.env.HOST || (allowed.protocol === "https:" ? "0.0.0.0" : "127.0.0.1"), () => {
		console.log(`Rice Supporter listening on port ${port}`);
	});
}

module.exports = { createApp };
