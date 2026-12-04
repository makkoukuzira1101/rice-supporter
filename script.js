const MAX_VALUE = 100;
const SETTING_VALUE = 60;
const CURRENT_VALUE = 52;
const MINIMUM_VALUE = 46;

const tabList = document.querySelector(".tab-list");
const tabs = Array.from(tabList.querySelectorAll(".tab-button"));
const workspace = document.querySelector(".workspace");
const meterTab = document.querySelector("#meter-tab");
const meterPanel = document.querySelector("#meter-panel");
const meterArea = document.querySelector(".meter-area");
const compactLayout = window.matchMedia("(max-width: 760px)");
const verticalTabs = window.matchMedia("(min-width: 1100px)");
const gaugeTrack = document.querySelector(".gauge-track");
const markers = document.querySelector(".gauge-markers");
const waterFields = document.querySelector("#water-fields");
const questionInput = document.querySelector(".question-input");
const imageInput = document.querySelector(".image-input");
const uploadButton = document.querySelector(".upload-button");
const chatLog = document.querySelector(".chat-log");
const chatStatus = document.querySelector("#chat-status");
const saveHistoryButton = document.querySelector("#save-history");
const historyStatus = document.querySelector("#history-status");
const sendMessageButton = document.querySelector("#send-message");
const calendarGrid = document.querySelector("#calendar-grid");
const calendarMonth = document.querySelector("#calendar-month");
const previousMonthButton = document.querySelector("#previous-month");
const nextMonthButton = document.querySelector("#next-month");
const goToTodayButton = document.querySelector("#go-to-today");
const historyDetail = document.querySelector("#history-detail");
const historyDate = document.querySelector("#history-date");
const historyValue = document.querySelector("#history-value");
const historyImages = document.querySelector("#history-images");
const historyCloseButton = document.querySelector("#history-close");
const waterHistoryPeriod = document.querySelector("#water-history-period");
const waterHistoryYears = document.querySelector("#water-history-years");
const waterHistoryStatus = document.querySelector("#water-history-status");
const waterHistoryChart = document.querySelector("#water-history-chart");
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
let mainTab = tabs[0];
let waterHistory;
let selectedDateKey;

function selectTab(activeTab) {
	if (activeTab !== meterTab) {
		mainTab = activeTab;
	}

	tabs.forEach((tab) => {
		const isActive = tab === activeTab;
		tab.setAttribute("aria-selected", String(isActive));
		tab.tabIndex = isActive ? 0 : -1;
		document.getElementById(tab.getAttribute("aria-controls")).hidden = !isActive;
	});

	if (activeTab.id === "calendar-tab") {
		const history = readHistory();
		renderWaterHistoryYears(history);
		updateWaterHistory(history);
	}
}

function updateMeterLayout({ matches }) {
	const focusedElement = document.activeElement;
	const meterHadFocus = meterArea.contains(focusedElement);

	if (matches) {
		meterTab.hidden = false;
		if (meterHadFocus) {
			selectTab(meterTab);
		}
		meterPanel.append(meterArea);
	} else {
		workspace.append(meterArea);
		selectTab(mainTab);
		meterTab.hidden = true;
		if (focusedElement === meterTab) {
			mainTab.focus();
		}
	}

	if (meterHadFocus) {
		focusedElement.focus();
	}
}

compactLayout.addEventListener("change", updateMeterLayout);
updateMeterLayout(compactLayout);

function updateTabOrientation({ matches }) {
	tabList.setAttribute("aria-orientation", matches ? "vertical" : "horizontal");
}

verticalTabs.addEventListener("change", updateTabOrientation);
updateTabOrientation(verticalTabs);

tabs.forEach((tab) => {
	tab.addEventListener("click", () => selectTab(tab));
	tab.addEventListener("keydown", (event) => {
		const visibleTabs = tabs.filter((item) => !item.hidden);
		const index = visibleTabs.indexOf(tab);
		const previousKey = verticalTabs.matches ? "ArrowUp" : "ArrowLeft";
		const nextKey = verticalTabs.matches ? "ArrowDown" : "ArrowRight";
		let nextIndex;
		switch (event.key) {
			case previousKey:
				nextIndex = (index + visibleTabs.length - 1) % visibleTabs.length;
				break;
			case nextKey:
				nextIndex = (index + 1) % visibleTabs.length;
				break;
			case "Home":
				nextIndex = 0;
				break;
			case "End":
				nextIndex = visibleTabs.length - 1;
				break;
			default:
				return;
		}

		event.preventDefault();
		selectTab(visibleTabs[nextIndex]);
		visibleTabs[nextIndex].focus();
	});
});

function updateWaterLevel() {
	const waterRatio = Math.max(0, Math.min(values.current / MAX_VALUE, 1));
	gaugeTrack.querySelector(".water-fill").style.setProperty(
		"--water-height",
		`${waterRatio * 100}%`,
	);
}

function createMarker(key, label) {
	const marker = document.createElement("div");
	marker.className = `measurement-block ${key}-marker`;
	marker.title = label;

	const field = document.createElement("label");
	field.className = "water-field";
	const name = document.createElement("span");
	name.textContent = label;
	const unit = document.createElement("span");
	unit.textContent = "mm";

	const input = document.createElement("input");
	input.className = "marker-input";
	input.type = "number";
	input.inputMode = "decimal";
	input.step = "any";
	input.min = "0";
	input.max = String(MAX_VALUE);
	input.value = values[key];
	field.append(name, input, unit);
	waterFields.appendChild(field);

	const updateMarker = (value) => {
		values[key] = Math.max(0, Math.min(value, MAX_VALUE));
		marker.style.top = `${(1 - values[key] / MAX_VALUE) * 100}%`;
		updateWaterLevel();
	};
	updateMarker(values[key]);

	marker.addEventListener("pointerdown", (event) => {
		const trackRect = gaugeTrack.getBoundingClientRect();
		const markerRect = marker.getBoundingClientRect();
		const startY = markerRect.top + markerRect.height / 2;
		const grabOffset = event.clientY - startY;
		marker.setPointerCapture(event.pointerId);

		const moveMarker = (moveEvent) => {
			const position = (moveEvent.clientY - grabOffset - trackRect.top) / trackRect.height;
			updateMarker(Math.round((1 - position) * MAX_VALUE));
			input.value = values[key];
		};

		marker.addEventListener("pointermove", moveMarker);
		marker.addEventListener(
			"lostpointercapture",
			() => marker.removeEventListener("pointermove", moveMarker),
			{ once: true },
		);
	});

	input.addEventListener("input", () => {
		if (Number.isFinite(input.valueAsNumber)) {
			updateMarker(input.valueAsNumber);
		}
	});
	input.addEventListener("blur", () => {
		input.value = values[key];
	});

	markers.appendChild(marker);
}

function renderGauge() {
	if (MAX_VALUE <= 0 || SETTING_VALUE > MAX_VALUE) {
		throw new Error("MAX_VALUE must be greater than zero and SETTING_VALUE must not exceed it.");
	}

	const maximumMarker = document.createElement("div");
	maximumMarker.className = "maximum-marker";
	maximumMarker.textContent = `${MAX_VALUE} mm`;
	markers.appendChild(maximumMarker);

	createMarker("current", "今の水位");
	createMarker("setting", "目標水位");
	createMarker("minimum", "最低水位");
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
			<span aria-hidden="true">${weather.icon}</span>
			<span class="weather-day-label">${weather.label}</span>
			<small>${Math.round(data.daily.temperature_2m_min[day])}°〜${Math.round(data.daily.temperature_2m_max[day])}°C</small>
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
	dateElement.textContent = today.toLocaleDateString("ja-JP", {
		month: "long", day: "numeric", weekday: "short",
	});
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

function renderWaterHistoryYears(history) {
	const currentYear = new Date().getFullYear();
	const years = new Set();
	for (const [key, entry] of Object.entries(history ?? {})) {
		const year = Number(key.slice(0, 4));
		if (year < currentYear && /^\d{4}-\d{2}-\d{2}$/.test(key) &&
			Number.isFinite(Date.parse(key)) && Number.isFinite(entry?.current)) {
			years.add(year);
		}
	}

	const selectedPeriod = waterHistoryPeriod.value;
	const options = [...years].sort((a, b) => b - a)
		.map((year) => new Option(`${year}年`, `year-${year}`));
	waterHistoryYears.replaceChildren(...options);
	waterHistoryYears.hidden = options.length === 0;
	waterHistoryPeriod.value = selectedPeriod;
	if (!waterHistoryPeriod.value) {
		waterHistoryPeriod.selectedIndex = 0;
	}
}

function updateWaterHistory(history = readHistory()) {
	const today = new Date();
	const period = waterHistoryPeriod.value;
	let start;
	let end = today;
	if (period.startsWith("year-")) {
		const year = Number(period.slice(5));
		start = new Date(year, 0, 1);
		end = new Date(year, 11, 31);
	} else {
		start = new Date(today.getFullYear(), today.getMonth() - Number(period), 1);
		const lastDayOfStartMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
		start.setDate(Math.min(today.getDate(), lastDayOfStartMonth));
	}

	const startKey = formatDateKey(start);
	const endKey = formatDateKey(end);
	const points = Object.keys(history ?? {})
		.filter((key) => key >= startKey && key <= endKey && Number.isFinite(history[key]?.current) &&
			Number.isFinite(Date.parse(key)))
		.sort()
		.map((key) => ({ date: Date.parse(key), value: history[key].current }));
	waterHistory = { start: Date.parse(startKey), end: Date.parse(endKey), points };

	const range = `${formatDateLabel(start)}〜${formatDateLabel(end)}`;
	const latest = points.at(-1);
	waterHistoryStatus.textContent = latest
		? `${range} · ${points.length}件 · 最新 ${latest.value} mm`
		: `${range} · この期間の水位記録はありません。`;
	waterHistoryChart.hidden = !latest;
	drawWaterHistory();
}

function drawWaterHistory() {
	const { width, height } = waterHistoryChart.getBoundingClientRect();
	if (!width || !height) {
		return;
	}

	const { start, end, points } = waterHistory;
	const context = waterHistoryChart.getContext("2d");
	const colors = getComputedStyle(waterHistoryChart);
	const accent = colors.getPropertyValue("--accent").trim();
	const pixelRatio = window.devicePixelRatio || 1;
	waterHistoryChart.width = Math.round(width * pixelRatio);
	waterHistoryChart.height = Math.round(height * pixelRatio);
	context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

	const left = 38;
	const right = width - 18;
	const top = 30;
	const bottom = height - 27;
	const xFor = (date) => left + ((date - start) / (end - start)) * (right - left);
	const yFor = (value) => bottom - (value / MAX_VALUE) * (bottom - top);
	context.font = '14px "Meiryo", "Yu Gothic", sans-serif';
	context.fillStyle = colors.getPropertyValue("--muted").trim();
	context.fillText("mm", 4, 14);
	context.textAlign = "right";
	context.textBaseline = "middle";
	context.strokeStyle = colors.getPropertyValue("--frame").trim();
	for (const value of [0, 25, 50, 75, MAX_VALUE]) {
		const y = yFor(value);
		context.fillText(value, left - 7, y);
		context.beginPath();
		context.moveTo(left, y);
		context.lineTo(right, y);
		context.stroke();
	}

	const dateLabel = new Intl.DateTimeFormat("ja-JP", { month: "numeric", day: "numeric", timeZone: "UTC" });
	context.textAlign = "center";
	for (const date of [start, Math.round((start + end) / 2), end]) {
		context.fillText(dateLabel.format(date), xFor(date), bottom + 15);
	}

	context.strokeStyle = accent;
	context.lineWidth = 2;
	context.lineJoin = "round";
	if (points.length > 1) {
		context.beginPath();
		context.moveTo(xFor(points[0].date), yFor(points[0].value));
		for (const point of points.slice(1)) {
			context.lineTo(xFor(point.date), yFor(point.value));
		}
		context.stroke();
	}

	context.fillStyle = accent;
	for (const point of points) {
		context.beginPath();
		context.arc(xFor(point.date), yFor(point.value), 2.5, 0, Math.PI * 2);
		context.fill();
	}
}

function loadHistoryDetail(dateKey) {
	calendarGrid.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
	calendarGrid.querySelector(`[data-date="${dateKey}"]`)?.setAttribute("aria-pressed", "true");
	selectedDateKey = dateKey;
	const entry = readHistory()[dateKey];
	historyDetail.hidden = false;
	historyDate.textContent = formatDateLabel(new Date(`${dateKey}T00:00:00`));
	historyImages.replaceChildren();
	if (!entry) {
		historyValue.textContent = "この日の水位の記録はありません。";
		return;
	}

	historyValue.textContent = `今の水位 ${entry.current} mm ／ 目標 ${entry.setting} mm ／ 最低 ${entry.minimum} mm`;

	entry.images?.forEach((image) => {
		const img = document.createElement("img");
		img.src = image.dataUrl;
		img.alt = image.fileName;
		historyImages.appendChild(img);
	});
}

function renderCalendar() {
	const year = calendarDate.getFullYear();
	const month = calendarDate.getMonth();
	const firstDay = new Date(year, month, 1);
	const lastDay = new Date(year, month + 1, 0);
	const startOffset = firstDay.getDay();
	const history = readHistory();
	const todayKey = formatDateKey(new Date());
	calendarMonth.textContent = `${year}年${month + 1}月`;
	historyDetail.hidden = true;
	selectedDateKey = undefined;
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
		button.setAttribute("aria-pressed", "false");
		const entry = history[dateKey];
		if (entry) {
			button.classList.add("has-record");
		}
		if (dateKey === todayKey) {
			button.classList.add("is-today");
			button.setAttribute("aria-current", "date");
		}
		const label = entry ? `水位 ${entry.current} mm` : "記録なし";
		button.setAttribute("aria-label", `${formatDateLabel(date)}、${label}`);
		const dayNumber = document.createElement("span");
		dayNumber.textContent = day;
		button.append(dayNumber);
		if (entry) {
			const level = document.createElement("small");
			level.textContent = `${entry.current} mm`;
			button.append(level);
		}
		button.addEventListener("click", () => {
			loadHistoryDetail(dateKey);
			historyDate.focus();
		});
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
	if (saveHistoryButton.getAttribute("aria-disabled") === "true") {
		return;
	}
	const now = new Date();
	const dateKey = formatDateKey(now);
	const waterValues = { ...values };
	saveHistoryButton.setAttribute("aria-disabled", "true");
	historyStatus.textContent = "記録しています。";
	try {
		const images = await Promise.all(
			selectedImages.map(async ({ file }) => ({
				fileName: file.name,
				dataUrl: await fileToDataUrl(file),
			})),
		);
		const history = readHistory();
		history[dateKey] = { ...waterValues, images, savedAt: now.toISOString() };
		writeHistory(history);
		calendarDate = now;
		renderCalendar();
		loadHistoryDetail(dateKey);
		updateWaterHistory(history);
		historyStatus.textContent = `今日の水位（${waterValues.current} mm）を記録しました。`;
	} catch {
		historyStatus.textContent = "記録できませんでした。もう一度お試しください。";
	} finally {
		saveHistoryButton.removeAttribute("aria-disabled");
	}
}

function addImagePreview(file) {
	if (!file.type.startsWith("image/")) {
		return;
	}

	chatStatus.textContent = "";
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
	removeButton.textContent = "外す";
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
		uploadButton.focus();
	});

	preview.append(thumbnail, name, removeButton);
	chatLog.appendChild(preview);
	chatLog.scrollTop = chatLog.scrollHeight;
}

uploadButton.addEventListener("click", () => imageInput.click());
saveHistoryButton.addEventListener("click", saveCurrentHistory);
waterHistoryPeriod.addEventListener("change", () => updateWaterHistory());
new ResizeObserver(drawWaterHistory).observe(waterHistoryChart);
historyCloseButton.addEventListener("click", () => {
	historyDetail.hidden = true;
	const selectedDay = calendarGrid.querySelector(`[data-date="${selectedDateKey}"]`);
	selectedDay?.setAttribute("aria-pressed", "false");
	selectedDay?.focus();
	selectedDateKey = undefined;
});
previousMonthButton.addEventListener("click", () => {
	calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1);
	renderCalendar();
});
nextMonthButton.addEventListener("click", () => {
	calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
	renderCalendar();
});
goToTodayButton.addEventListener("click", () => {
	calendarDate = new Date();
	renderCalendar();
	loadHistoryDetail(formatDateKey(calendarDate));
	calendarGrid.querySelector('[aria-current="date"]')?.focus();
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
		chatStatus.textContent = "相談したいことを書くか、写真を追加してください。";
		questionInput.focus();
		return;
	}

	chatStatus.textContent = "";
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
