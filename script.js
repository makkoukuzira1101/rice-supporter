const MAX_VALUE = 100;
const SETTING_VALUE = 60;
const CURRENT_VALUE = 52;
const MINIMUM_VALUE = 46;

const TRACK_HEIGHT = 320;
const gaugeTrack = document.querySelector(".gauge-track");
const markers = document.querySelector(".gauge-markers");
const questionInput = document.querySelector(".question-input");
const imageInput = document.querySelector(".image-input");
const uploadButton = document.querySelector(".upload-button");
const chatLog = document.querySelector(".chat-log");
const saveHistoryButton = document.querySelector("#save-history");
const sendMessageButton = document.querySelector("#send-message");
const calendarGrid = document.querySelector("#calendar-grid");
const calendarMonth = document.querySelector("#calendar-month");
const previousMonthButton = document.querySelector("#previous-month");
const nextMonthButton = document.querySelector("#next-month");
const historyDetail = document.querySelector("#history-detail");
const historyDate = document.querySelector("#history-date");
const historyValue = document.querySelector("#history-value");
const historyImages = document.querySelector("#history-images");
const historyCloseButton = document.querySelector("#history-close");
const weatherLocation = document.querySelector("#weather-location");
const weatherIcon = document.querySelector("#weather-icon");
const weatherTemperature = document.querySelector("#weather-temperature");
const weatherCondition = document.querySelector("#weather-condition");
const weatherForecast = document.querySelector("#weather-forecast");
const selectedImages = [];
const imageUrls = new Set();
const values = {
	setting: SETTING_VALUE,
	current: CURRENT_VALUE,
	minimum: MINIMUM_VALUE,
};
const STORAGE_KEY = "rice-supporter-history";
const WEATHER_CODES = {
	0: { label: "晴れ", icon: "☀️" },
	1: { label: "晴れ後曇り", icon: "🌤️" },
	2: { label: "晴れ後曇り", icon: "⛅" },
	3: { label: "曇り", icon: "☁️" },
	45: { label: "霧", icon: "🌫️" },
	48: { label: "霧", icon: "🌫️" },
	51: { label: "霧雨", icon: "🌦️" },
	53: { label: "霧雨", icon: "🌦️" },
	55: { label: "強い霧雨", icon: "🌧️" },
	56: { label: "凍結霧雨", icon: "🌧️" },
	57: { label: "凍結霧雨", icon: "🌧️" },
	61: { label: "小雨", icon: "🌦️" },
	63: { label: "雨", icon: "🌧️" },
	65: { label: "強い雨", icon: "🌧️" },
	66: { label: "凍結雨", icon: "🌧️" },
	67: { label: "強い凍結雨", icon: "🌧️" },
	71: { label: "雪", icon: "🌨️" },
	73: { label: "雪", icon: "🌨️" },
	75: { label: "強い雪", icon: "❄️" },
	77: { label: "みぞれ", icon: "🌨️" },
	80: { label: "にわか雨", icon: "🌦️" },
	81: { label: "雨", icon: "🌧️" },
	82: { label: "豪雨", icon: "🌧️" },
	85: { label: "雪", icon: "🌨️" },
	86: { label: "強い雪", icon: "❄️" },
	95: { label: "雷雨", icon: "⛈️" },
	96: { label: "雷雨", icon: "⛈️" },
	99: { label: "雷雨", icon: "⛈️" },
};
let calendarDate = new Date();

function valueToPosition(value) {
	const ratio = Math.max(0, Math.min(value / MAX_VALUE, 1));
	return (1 - ratio) * TRACK_HEIGHT;
}

function updateWaterLevel() {
	const waterRatio = Math.max(0, Math.min(values.current / MAX_VALUE, 1));
	gaugeTrack.querySelector(".water-fill").style.setProperty(
		"--water-height",
		`${waterRatio * 100}%`,
	);
}

function createMarker(className, key) {
	const marker = document.createElement("div");
	marker.className = `measurement-block ${className}`;
	marker.dataset.key = key;
	marker.style.top = `${valueToPosition(values[key])}px`;

	const input = document.createElement("input");
	input.className = "marker-input";
	input.type = "number";
	input.min = "0";
	input.max = String(MAX_VALUE);
	input.value = values[key];
	input.setAttribute("aria-label", `${key} value in millimeters`);
	marker.appendChild(input);

	marker.addEventListener("pointerdown", (event) => {
		const trackRect = gaugeTrack.getBoundingClientRect();
		const markerRect = marker.getBoundingClientRect();
		const grabOffset = event.clientY - markerRect.top - markerRect.height / 2;

		marker.setPointerCapture(event.pointerId);

		const moveMarker = (moveEvent) => {
			if (!marker.hasPointerCapture(moveEvent.pointerId)) {
				return;
			}

			const position = Math.max(
				0,
				Math.min(moveEvent.clientY - grabOffset - trackRect.top, TRACK_HEIGHT),
			);
			values[key] = Math.round((1 - position / TRACK_HEIGHT) * MAX_VALUE);
			input.value = values[key];
			marker.style.top = `${valueToPosition(values[key])}px`;
			updateWaterLevel();
		};

		marker.addEventListener("pointermove", moveMarker);
		marker.addEventListener(
			"lostpointercapture",
			() => marker.removeEventListener("pointermove", moveMarker),
			{ once: true },
		);
	});

	marker.addEventListener("click", () => {
		markers.querySelectorAll(".measurement-block.selected").forEach((item) => {
			item.classList.remove("selected");
		});
		marker.classList.add("selected");
		input.focus();
		input.select();
	});

	input.addEventListener("input", () => {
		const nextValue = Number(input.value);
		if (!Number.isFinite(nextValue)) {
			return;
		}

		values[key] = Math.max(0, Math.min(nextValue, MAX_VALUE));
		input.value = values[key];
		marker.style.top = `${valueToPosition(values[key])}px`;
		updateWaterLevel();
	});

	markers.appendChild(marker);
}

function renderGauge() {
	if (MAX_VALUE <= 0 || SETTING_VALUE > MAX_VALUE) {
		throw new Error("MAX_VALUE must be greater than zero and SETTING_VALUE must not exceed it.");
	}

	const maximumMarker = document.createElement("div");
	maximumMarker.className = "maximum-marker";
	maximumMarker.innerHTML = `<span>${MAX_VALUE}mm</span>`;
	markers.appendChild(maximumMarker);

	createMarker("setting-marker", "setting");
	createMarker("current-marker", "current");
	createMarker("minimum-marker", "minimum");
	updateWaterLevel();
}

function getWeatherLabel(code) {
	return WEATHER_CODES[code] ?? { label: "天気なし", icon: "❔" };
}

function renderWeatherForecast(data, locationName) {
	weatherLocation.textContent = locationName;
	const current = data.current;
	const currentWeather = getWeatherLabel(current.weather_code);
	weatherIcon.textContent = currentWeather.icon;
	weatherTemperature.textContent = `${Math.round(current.temperature_2m)}°C`;
	weatherCondition.textContent = currentWeather.label;
	weatherForecast.replaceChildren();

	for (let day = 0; day < data.daily.time.length; day += 1) {
		const item = document.createElement("div");
		item.className = "weather-day";
		const date = new Date(`${data.daily.time[day]}T00:00:00`);
		const weather = getWeatherLabel(data.daily.weather_code[day]);
		item.innerHTML = `
			<strong>${day === 0 ? "今日" : date.toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" })}</strong>
			<span>${weather.icon}</span>
			<small>${Math.round(data.daily.temperature_2m_min[day])}°C / ${Math.round(data.daily.temperature_2m_max[day])}°C</small>
		`;
		weatherForecast.appendChild(item);
	}
}

function showWeatherError(message) {
	weatherLocation.textContent = "天気情報を取得できません";
	weatherIcon.textContent = "⚠️";
	weatherTemperature.textContent = "--°C";
	weatherCondition.textContent = message;
	weatherForecast.replaceChildren();
}

async function loadWeather(latitude, longitude, locationName) {
	try {
		const url = new URL("https://api.open-meteo.com/v1/forecast");
		url.search = new URLSearchParams({
			latitude,
			longitude,
			current: "temperature_2m,weather_code,wind_speed_10m",
			daily: "weather_code,temperature_2m_max,temperature_2m_min",
			forecast_days: "3",
			timezone: "Asia/Tokyo",
		}).toString();

		const response = await fetch(url);
		if (!response.ok) {
			throw new Error("天気情報の取得に失敗しました");
		}

		const data = await response.json();
		renderWeatherForecast(data, locationName);
	} catch (error) {
		showWeatherError(error.message);
	}
}

function getWeatherByBrowserLocation() {
	if (!navigator.geolocation) {
		loadWeather(35.6762, 139.6503, "東京");
		return;
	}

	navigator.geolocation.getCurrentPosition(
		(position) => {
			const locationName = "現在地";
			loadWeather(position.coords.latitude, position.coords.longitude, locationName);
		},
		() => {
			loadWeather(35.6762, 139.6503, "東京");
		},
		{ enableHighAccuracy: true, timeout: 10000 },
	);
}

function renderTodayDate() {
	const dateElement = document.querySelector("#today-date");
	if (!dateElement) {
		return;
	}

	const today = new Date();
	dateElement.textContent = `${today.getFullYear()}/${String(today.getMonth() + 1).padStart(2, "0")}/${String(today.getDate()).padStart(2, "0")}`;
}

renderGauge();
renderTodayDate();
getWeatherByBrowserLocation();

function formatDateKey(date) {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function formatDateLabel(date) {
	return `${date.getFullYear()}年${String(date.getMonth() + 1).padStart(2, "0")}月${String(date.getDate()).padStart(2, "0")}日`;
}

function readHistory() {
	try {
		const data = localStorage.getItem(STORAGE_KEY);
		return data ? JSON.parse(data) : {};
	} catch {
		return {};
	}
}

function writeHistory(history) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

function loadHistoryDetail(dateKey) {
	const entry = readHistory()[dateKey];
	if (!entry) {
		historyDetail.hidden = true;
		return;
	}

	historyDetail.hidden = false;
	historyDate.textContent = formatDateLabel(new Date(`${dateKey}T00:00:00`));
	historyValue.textContent = `設定 ${entry.setting}mm · 現在 ${entry.current}mm · 最低 ${entry.minimum}mm`;
	historyImages.replaceChildren();

	entry.images?.forEach((image) => {
		const img = document.createElement("img");
		img.src = image.dataUrl;
		img.alt = image.fileName;
		historyImages.appendChild(img);
	});

	if (!entry.images?.length) {
		historyValue.textContent += " · 画像なし";
	}
}

function renderCalendar() {
	const year = calendarDate.getFullYear();
	const month = calendarDate.getMonth();
	const firstDay = new Date(year, month, 1);
	const lastDay = new Date(year, month + 1, 0);
	const startOffset = firstDay.getDay();
	const history = readHistory();
	calendarMonth.textContent = `${year}年${month + 1}月`;
	calendarGrid.replaceChildren();

	for (let index = 0; index < startOffset; index += 1) {
		const filler = document.createElement("div");
		calendarGrid.appendChild(filler);
	}

	for (let day = 1; day <= lastDay.getDate(); day += 1) {
		const date = new Date(year, month, day);
		const dateKey = formatDateKey(date);
		const button = document.createElement("button");
		button.type = "button";
		button.className = "calendar-day";
		button.dataset.date = dateKey;
		if (history[dateKey]) {
			button.classList.add("has-record");
		}
		if (formatDateKey(new Date()) === dateKey) {
			button.classList.add("is-today");
		}
		if (date.getMonth() !== month) {
			button.classList.add("is-other-month");
		}
		button.innerHTML = `<span>${day}</span><small>${history[dateKey] ? `${history[dateKey].current}mm` : ""}</small>`;
		button.addEventListener("click", () => loadHistoryDetail(dateKey));
		calendarGrid.appendChild(button);
	}
}

function fileToDataUrl(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.addEventListener("load", () => resolve(reader.result));
		reader.addEventListener("error", () => reject(reader.error));
		reader.readAsDataURL(file);
	});
}

async function saveCurrentHistory() {
	const dateKey = formatDateKey(new Date());
	const history = readHistory();
	const imageRecords = await Promise.all(
		selectedImages.map(async ({ file }) => ({
			fileName: file.name,
			dataUrl: await fileToDataUrl(file),
		})),
	);

	history[dateKey] = {
		setting: values.setting,
		current: values.current,
		minimum: values.minimum,
		images: imageRecords,
		savedAt: new Date().toISOString(),
	};
	writeHistory(history);
	loadHistoryDetail(dateKey);
	renderCalendar();
	saveHistoryButton.textContent = "記録しました";
	window.setTimeout(() => {
		saveHistoryButton.textContent = "水位を記録";
	}, 1500);
}

function showPlaceholderIfEmpty() {
	if (chatLog.querySelector(".chat-message")) {
		return;
	}

	const placeholder = document.createElement("p");
	placeholder.className = "chat-placeholder";
	placeholder.textContent = "質問を入力して送信してください。";
	chatLog.appendChild(placeholder);
}

function addImagePreview(file) {
	if (!file.type.startsWith("image/")) {
		return;
	}

	chatLog.querySelector(".chat-placeholder")?.remove();
	const imageUrl = URL.createObjectURL(file);
	imageUrls.add(imageUrl);

	const preview = document.createElement("div");
	preview.className = "chat-message user-message attachment-preview";

	const thumbnail = document.createElement("img");
	thumbnail.className = "attachment-thumbnail";
	thumbnail.src = imageUrl;
	thumbnail.alt = file.name;

	const name = document.createElement("span");
	name.className = "attachment-name";
	name.textContent = file.name;

	const removeButton = document.createElement("button");
	removeButton.className = "remove-attachment";
	removeButton.type = "button";
	removeButton.textContent = "×";
	removeButton.setAttribute("aria-label", `${file.name}を添付から削除`);

	const image = { file, imageUrl, preview };
	selectedImages.push(image);
	removeButton.addEventListener("click", () => {
		const imageIndex = selectedImages.indexOf(image);
		if (imageIndex !== -1) {
			selectedImages.splice(imageIndex, 1);
		}
		URL.revokeObjectURL(imageUrl);
		imageUrls.delete(imageUrl);
		preview.remove();
		showPlaceholderIfEmpty();
	});

	preview.append(thumbnail, name, removeButton);
	chatLog.appendChild(preview);
	chatLog.scrollTop = chatLog.scrollHeight;
}

uploadButton.addEventListener("click", () => imageInput.click());
saveHistoryButton.addEventListener("click", saveCurrentHistory);
historyCloseButton.addEventListener("click", () => {
	historyDetail.hidden = true;
});
previousMonthButton.addEventListener("click", () => {
	calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1);
	renderCalendar();
});
nextMonthButton.addEventListener("click", () => {
	calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
	renderCalendar();
});

imageInput.addEventListener("change", () => {
	Array.from(imageInput.files).forEach(addImagePreview);
	imageInput.value = "";
});

window.addEventListener("pagehide", () => {
	imageUrls.forEach((imageUrl) => URL.revokeObjectURL(imageUrl));
});

function sendMessage() {
	const question = questionInput.value.trim();
	if (!question && selectedImages.length === 0) {
		return;
	}

	chatLog.querySelector(".chat-placeholder")?.remove();
	const message = document.createElement("div");
	message.className = "chat-message user-message sent-message";

	if (selectedImages.length > 0) {
		const imageList = document.createElement("div");
		imageList.className = "sent-images";
		selectedImages.forEach(({ file, imageUrl }) => {
			const image = document.createElement("img");
			image.className = "attachment-thumbnail";
			image.src = imageUrl;
			image.alt = file.name;
			imageList.appendChild(image);
		});
		message.appendChild(imageList);
	}

	if (question) {
		const caption = document.createElement("p");
		caption.className = "attachment-caption";
		caption.textContent = question;
		message.appendChild(caption);
	}

	selectedImages.forEach(({ preview }) => preview.remove());
	selectedImages.length = 0;
	if (message.querySelector(".sent-images")) {
		message.classList.add("attachment-preview");
	}
	chatLog.appendChild(message);
	chatLog.scrollTop = chatLog.scrollHeight;
	questionInput.value = "";
}

sendMessageButton.addEventListener("click", sendMessage);
questionInput.addEventListener("keydown", (event) => {
	if (event.key !== "Enter" || event.isComposing) {
		return;
	}

	event.preventDefault();
	sendMessage();
});

calendarDate = new Date();
renderCalendar();
loadHistoryDetail(formatDateKey(new Date()));

const weatherCard = document.querySelector(".weather-card");
const rulerWrap = document.querySelector(".ruler-wrap");

function positionRulerBelowWeather() {
	if (!weatherCard || !rulerWrap) {
		return;
	}

	const nextTop = weatherCard.offsetTop + weatherCard.offsetHeight + 18;
	rulerWrap.style.top = `${Math.max(280, nextTop)}px`;
}

if (typeof ResizeObserver !== "undefined") {
	const weatherResizeObserver = new ResizeObserver(positionRulerBelowWeather);
	weatherResizeObserver.observe(weatherCard);
}
window.addEventListener("resize", positionRulerBelowWeather);
positionRulerBelowWeather();
