const monthNames = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];
const weekdays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
const showPalette = ["#d7a84d", "#bd7058", "#7f91a6", "#9b778b", "#c09a72", "#a85f66"];

const calendar = document.querySelector("#calendar");
const calendarTitle = document.querySelector("#calendar-title");
const heroMonth = document.querySelector("#hero-month");
const detailMonth = document.querySelector("#detail-month");
const detailDay = document.querySelector("#detail-day");
const detailWeekday = document.querySelector("#detail-weekday");
const detailTimes = document.querySelector("#detail-times");
const showFilter = document.querySelector("#show-filter");
const showLegend = document.querySelector("#show-legend");
const prevButton = document.querySelector("#prev-month");
const nextButton = document.querySelector("#next-month");
const showDayCount = document.querySelector("#show-day-count");
const showCount = document.querySelector("#show-count");
const lastUpdated = document.querySelector("#last-updated");

let scheduleData;
let availableMonths = [];
let currentMonthIndex = 0;
let selectedShow = "all";
let showColors = new Map();

function clearElement(element) {
  while (element.firstChild) element.removeChild(element.firstChild);
}

function replaceElementChildren(element, children) {
  clearElement(element);
  children.forEach((child) => element.appendChild(child));
}

function monthKey(dateText) {
  return dateText.slice(0, 7);
}

function localMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function eventsForCurrentMonth() {
  const activeMonth = availableMonths[currentMonthIndex];
  return scheduleData.events.filter((event) => {
    const showMatches = selectedShow === "all" || event.show === selectedShow;
    return monthKey(event.date) === activeMonth && showMatches;
  });
}

function groupByDay(events) {
  return events.reduce((groups, event) => {
    const day = Number(event.date.slice(8, 10));
    if (!groups[day]) groups[day] = [];
    groups[day].push(event);
    return groups;
  }, {});
}

function showDetail(day, button, events) {
  document.querySelectorAll(".calendar-day.selected").forEach((item) => {
    item.classList.remove("selected");
    item.removeAttribute("aria-current");
  });

  button.classList.add("selected");
  button.setAttribute("aria-current", "date");
  const [year, month] = availableMonths[currentMonthIndex].split("-").map(Number);
  detailMonth.textContent = `${month}月`;
  detailDay.textContent = String(day).padStart(2, "0");
  detailWeekday.textContent = weekdays[new Date(year, month - 1, day).getDay()];
  if (!events.length) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "no-show-message";
    emptyMessage.textContent = "当日暂无演出";
    replaceElementChildren(detailTimes, [emptyMessage]);
    return;
  }
  replaceElementChildren(
    detailTimes,
    events.map((event) => {
      const wrapper = document.createElement("div");
      const time = document.createElement("span");
      const info = document.createElement("p");
      wrapper.className = "detail-event";
      time.className = "show-time";
      time.style.setProperty("--show-color", showColors.get(event.show));
      time.textContent = event.time;
      info.className = "event-name";
      info.textContent = `《${event.show}》${event.role ? ` · ${event.role}` : ""}${event.venue ? ` · ${event.venue}` : ""}`;
      wrapper.appendChild(time);
      wrapper.appendChild(info);
      return wrapper;
    }),
  );
}

function renderCalendar() {
  const activeMonth = availableMonths[currentMonthIndex];
  const [year, month] = activeMonth.split("-").map(Number);
  const monthIndex = month - 1;
  const filteredEvents = eventsForCurrentMonth();
  const eventsByDay = groupByDay(filteredEvents);
  const firstDay = new Date(year, monthIndex, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(year, monthIndex, 1 - mondayOffset);
  const cells = mondayOffset + new Date(year, month, 0).getDate() > 35 ? 42 : 35;
  const today = new Date();
  let firstShowButton = null;
  let firstShowDay = null;

  clearElement(calendar);
  calendar.setAttribute("aria-label", `${year}年${month}月日历`);
  calendarTitle.textContent = `${year}年${month}月`;
  heroMonth.textContent = `${monthNames[monthIndex]} · ${year}`;
  showCount.textContent = filteredEvents.length;
  showDayCount.textContent = Object.keys(eventsByDay).length;
  prevButton.disabled = currentMonthIndex === 0;
  nextButton.disabled = currentMonthIndex === availableMonths.length - 1;

  for (let index = 0; index < cells; index += 1) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);
    const day = date.getDate();
    const isCurrentMonth = date.getMonth() === monthIndex;
    const dayEvents = isCurrentMonth ? eventsByDay[day] : null;
    const button = document.createElement("button");
    const number = document.createElement("span");

    button.type = "button";
    button.className = "calendar-day";
    number.className = "day-number";
    number.textContent = String(day);
    button.appendChild(number);

    if (isCurrentMonth) button.classList.add("current-month");
    if (date.toDateString() === today.toDateString()) button.classList.add("today");

    if (dayEvents && dayEvents.length) {
      button.classList.add("has-show");
      if (dayEvents.length > 1) button.classList.add("double-show");
      const markers = document.createElement("span");
      markers.className = "show-markers";
      markers.setAttribute("aria-hidden", "true");
      dayEvents.forEach((event) => {
        const markerItem = document.createElement("span");
        const marker = document.createElement("i");
        const markerTime = document.createElement("span");
        markerItem.className = "show-marker-item";
        marker.className = "show-marker";
        marker.style.setProperty("--show-color", showColors.get(event.show));
        markerTime.className = "show-marker-time";
        markerTime.textContent = event.time;
        markerItem.appendChild(marker);
        markerItem.appendChild(markerTime);
        markers.appendChild(markerItem);
      });
      button.appendChild(markers);
      button.setAttribute("aria-label", `${month}月${day}日，${dayEvents.map((event) => `${event.time}《${event.show}》`).join("、")}`);
      button.addEventListener("click", () => showDetail(day, button, dayEvents));
      if (!firstShowButton) {
        firstShowButton = button;
        firstShowDay = day;
      }
    } else {
      if (isCurrentMonth) {
        button.setAttribute("aria-label", `${month}月${day}日，无演出`);
        button.addEventListener("click", () => showDetail(day, button, []));
      } else {
        button.disabled = true;
        button.setAttribute("aria-label", `${day}日，非本月`);
      }
    }
    calendar.appendChild(button);
  }

  if (firstShowButton) {
    showDetail(firstShowDay, firstShowButton, eventsByDay[firstShowDay]);
  } else {
    detailMonth.textContent = `${month}月`;
    detailDay.textContent = "--";
    detailWeekday.textContent = "本月暂无演出";
    clearElement(detailTimes);
  }
}

function buildFilters() {
  const shows = [...new Set(scheduleData.events.map((event) => event.show))].sort();
  showColors = new Map(shows.map((show, index) => [show, showPalette[index % showPalette.length]]));
  shows.forEach((show) => {
    const showEvents = scheduleData.events.filter((event) => event.show === show);
    const role = showEvents.length ? showEvents[0].role : "";
    const option = document.createElement("option");
    const legendItem = document.createElement("span");
    const legendDot = document.createElement("i");
    option.value = show;
    option.textContent = show;
    legendItem.className = "legend-item";
    legendDot.className = "legend-dot";
    legendDot.style.setProperty("--show-color", showColors.get(show));
    legendItem.appendChild(legendDot);
    legendItem.appendChild(document.createTextNode(`${show}${role ? ` · ${role}` : ""}`));
    showFilter.appendChild(option);
    showLegend.appendChild(legendItem);
  });
}

async function start() {
  const response = await fetch("schedules.json");
  if (!response.ok) throw new Error("排期数据加载失败");
  scheduleData = await response.json();
  const thisMonth = localMonthKey();
  availableMonths = [...new Set([
    ...scheduleData.events.map((event) => monthKey(event.date)),
    thisMonth,
  ])].sort();
  currentMonthIndex = availableMonths.indexOf(thisMonth);
  lastUpdated.textContent = `更新于 ${scheduleData.updatedAt}`;
  buildFilters();
  renderCalendar();
}

showFilter.addEventListener("change", (event) => {
  selectedShow = event.target.value;
  renderCalendar();
});
prevButton.addEventListener("click", () => {
  if (currentMonthIndex > 0) currentMonthIndex -= 1;
  renderCalendar();
});
nextButton.addEventListener("click", () => {
  if (currentMonthIndex < availableMonths.length - 1) currentMonthIndex += 1;
  renderCalendar();
});

start().catch(() => {
  calendar.innerHTML = '<p class="load-error">排期暂时无法加载，请稍后再试。</p>';
});
