"use client";
import { loadLocal, saveLocal } from "../lib/client-storage";
import { useState, useEffect, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════════
   STORAGE
   ═══════════════════════════════════════════════════════════════════ */
const STORE_CLIENTS = "clients";
const STORE_TEAM = "team";
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function fmtDate(d) { if (!d) return "—"; return new Date(d).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" }); }
function fmtMoney(n) { return n ? Number(n).toLocaleString("ru-RU") + " ₽" : "—"; }
function fmtTime(d) { if (!d) return ""; return new Date(d).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }

/* ═══════════════════════════════════════════════════════════════════
   STUDIO BRANDING
   ═══════════════════════════════════════════════════════════════════ */
const STUDIO = {
  name: "DINA EZER",
  subtitle: "Interior Design Bureau",
  tagline: "Дизайн-бюро интерьеров",
  primary: "#8B6914",
  primaryDark: "#6B5010",
  primaryLight: "#A37D1C",
  accent: "#1a1a1a",
  surface: "#FFFFFF",
  surfaceLight: "#F7F5F0",
  border: "#E5E0D5",
  borderLight: "#D4CFC2",
  text: "#1C1917",
  textMuted: "#6B6560",
  textDim: "#9C9590",
};

/* ═══════════════════════════════════════════════════════════════════
   TEAM — studio specialists
   ═══════════════════════════════════════════════════════════════════ */
const ROLES = {
  lead:       { label: "Руководитель проекта", color: "#C4A035", icon: "👑" },
  designer:   { label: "Дизайнер",             color: "#7C9AE0", icon: "🎨" },
  visualizer: { label: "Визуализатор",         color: "#E07CB4", icon: "🖥" },
  draftsman:  { label: "Чертёжник",            color: "#7CE0B4", icon: "📐" },
  measurer:   { label: "Обмерщик",             color: "#E0C07C", icon: "📏" },
  manager:    { label: "Менеджер проекта",     color: "#C07CE0", icon: "📋" },
};

const TAX_SYSTEMS = {
  ip_usn6:    { label: "ИП УСН 6%",           rate: 0.06, desc: "6% от дохода" },
  ip_usn15:   { label: "ИП УСН 15%",          rate: 0.15, desc: "15% от прибыли" },
  ip_patent:  { label: "ИП Патент",            rate: 0,    desc: "Фикс. платёж" },
  ooo_usn6:   { label: "ООО УСН 6%",          rate: 0.06, desc: "6% от дохода" },
  ooo_osno:   { label: "ООО ОСНО",             rate: 0.20, desc: "20% налог + 20% НДС" },
  self:       { label: "Самозанятый",          rate: 0.06, desc: "6% от юрлиц" },
  npd:        { label: "НПД (самозанятый 4%)", rate: 0.04, desc: "4% от физлиц" },
  employee:   { label: "Трудовой договор",     rate: 0.30, desc: "~30% взносы сверху" },
};

const DEFAULT_TEAM = [
  { id: "tm1", name: "Дина Зарипова",     role: "lead",       rate: 0,     type: "staff",     phone: "+7 987 290 65 85", avatar: "ДЗ", tax: "ip_usn6" },
  { id: "tm2", name: "Алина Сафиуллина",  role: "designer",   rate: 45000, type: "staff",     phone: "+7 917 111 22 33", avatar: "АС", tax: "employee" },
  { id: "tm3", name: "Рустам Галимов",    role: "visualizer", rate: 5000,  type: "outsource", phone: "+7 960 444 55 66", avatar: "РГ", rateUnit: "за ракурс", tax: "self" },
  { id: "tm4", name: "Марина Ковалёва",   role: "draftsman",  rate: 3500,  type: "outsource", phone: "+7 927 777 88 99", avatar: "МК", rateUnit: "за лист", tax: "self" },
  { id: "tm5", name: "Ильнар Хасанов",    role: "measurer",   rate: 8000,  type: "outsource", phone: "+7 960 222 33 44", avatar: "ИХ", rateUnit: "за объект", tax: "ip_usn6" },
  { id: "tm6", name: "Карина Миннуллина", role: "manager",    rate: 35000, type: "staff",     phone: "+7 917 555 66 77", avatar: "КМ", tax: "employee" },
];

/* Studio settings (logo, name etc.) */
const STORE_SETTINGS = "settings";
const DEFAULT_SETTINGS = { logoUrl: "", studioName: STUDIO.name, studioSubtitle: STUDIO.subtitle };

/* ═══════════════════════════════════════════════════════════════════
   REAL WORKFLOW STAGES — in correct design process order
   ═══════════════════════════════════════════════════════════════════
   Phase 1: Договор + обмеры + фотофиксация
   Phase 2: Планировочные решения (может быть несколько вариантов)
   Phase 3: Визуализация (после утверждения планировки)
   Phase 4: Рабочая документация (вся техника)
   Phase 5: Сдача проекта
   ═══════════════════════════════════════════════════════════════════ */
const PROJECT_PHASES = [
  { id: "phase_start",  name: "Старт проекта",           color: "#6366f1" },
  { id: "phase_plan",   name: "Планировочные решения",    color: "#f59e0b" },
  { id: "phase_viz",    name: "Визуализация",             color: "#ec4899" },
  { id: "phase_docs",   name: "Рабочая документация",     color: "#06b6d4" },
  { id: "phase_final",  name: "Сдача проекта",            color: "#22c55e" },
  { id: "phase_supervise", name: "Авторский надзор",      color: "#f97316" },
];

const PROJECT_STAGES = [
  // Phase 1: Старт
  { id: "contract",      name: "Подписание договора",                    icon: "📝", phase: "phase_start" },
  { id: "brief",         name: "Заполнение брифа",                       icon: "📊", phase: "phase_start" },
  { id: "measurements",  name: "Обмеры помещения",                      icon: "📐", phase: "phase_start" },
  { id: "photofixation", name: "Фотофиксация исходного состояния",      icon: "📸", phase: "phase_start" },
  // Phase 2: Планировка
  { id: "planning_v1",   name: "Планировочное решение (вариант 1)",     icon: "🏗", phase: "phase_plan" },
  { id: "planning_v2",   name: "Планировочное решение (вариант 2)",     icon: "🏗", phase: "phase_plan" },
  { id: "planning_final",name: "Утверждение финальной планировки",      icon: "✅", phase: "phase_plan" },
  { id: "furniture",     name: "Расстановка мебели",                    icon: "🪑", phase: "phase_plan" },
  // Phase 3: Визуализация
  { id: "moodboard",     name: "Мудборд / концепция стиля",            icon: "🎭", phase: "phase_viz" },
  { id: "viz_main",      name: "3D-визуализация основных помещений",    icon: "🎨", phase: "phase_viz" },
  { id: "viz_secondary", name: "3D-визуализация остальных помещений",   icon: "🖼", phase: "phase_viz" },
  // Phase 4: Рабочая документация
  { id: "ceiling",       name: "Потолки и освещение",                   icon: "💡", phase: "phase_docs" },
  { id: "electrical",    name: "Электрика и розетки",                   icon: "⚡", phase: "phase_docs" },
  { id: "floors",        name: "Полы и покрытия",                       icon: "🔲", phase: "phase_docs" },
  { id: "plumbing",      name: "Сантехника",                            icon: "🚿", phase: "phase_docs" },
  { id: "walls",         name: "Развёртки стен",                        icon: "🧱", phase: "phase_docs" },
  { id: "specs_materials",name: "Спецификация материалов",              icon: "📦", phase: "phase_docs" },
  { id: "specs_furniture",name: "Спецификация мебели и оборудования",   icon: "📋", phase: "phase_docs" },
  // Phase 5: Сдача
  { id: "final_album",   name: "Финальный альбом проекта",              icon: "📚", phase: "phase_final" },
  { id: "handover",      name: "Передача проекта заказчику",            icon: "🤝", phase: "phase_final" },
  // Phase 6: Авторский надзор (опциональный, может быть включён или за доп. плату)
  { id: "supervision",   name: "Авторский надзор за реализацией",       icon: "👷", phase: "phase_supervise" },
  { id: "photo_result",  name: "Фотосъёмка реализованного интерьера",   icon: "📷", phase: "phase_supervise" },
];

const STAGE_STATUSES = {
  pending:      { label: "Ожидает",           color: "#57534e", bg: "#f5f5f4" },
  in_progress:  { label: "В работе",          color: "#f59e0b", bg: "#422006" },
  review:       { label: "На согласовании",   color: "#a78bfa", bg: "#2e1065" },
  revision:     { label: "Правки",            color: "#fb923c", bg: "#431407" },
  approved:     { label: "Утверждён ✓",       color: "#4ade80", bg: "#052e16" },
  overdue:      { label: "Просрочен ⏰",      color: "#ef4444", bg: "#450a0a" },
};

const CURRENCIES = { RUB: { symbol: "₽", rate: 1 }, USD: { symbol: "$", rate: 90 }, EUR: { symbol: "€", rate: 98 } };

const STORE_SUPPLIERS = "suppliers";

const CLIENT_STATUSES = {
  new:          { label: "Новый",                 color: "#6366f1" },
  measurements: { label: "Обмеры",                color: "#8b5cf6" },
  planning:     { label: "Планировка",            color: "#f59e0b" },
  visualization:{ label: "Визуализация",          color: "#ec4899" },
  documentation:{ label: "Рабочая документация",  color: "#06b6d4" },
  handover:     { label: "Сдача проекта",         color: "#10b981" },
  completed:    { label: "Завершён",              color: "#22c55e" },
  archived:     { label: "Архив",                  color: "#57534e" },
  cancelled:    { label: "Отменён",               color: "#ef4444" },
};

/* ═══════════════════════════════════════════════════════════════════
   INIT + DEMO DATA
   ═══════════════════════════════════════════════════════════════════ */
function initStages() {
  return PROJECT_STAGES.map(s => ({
    ...s, status: "pending", files: [], comments: [],
    sentToClient: false, clientResponse: null, updatedAt: null,
    assigneeId: null, cost: 0, costCurrency: "RUB", costNote: "",
    hoursSpent: 0, deadline: null, sentAt: null, approvalToken: null, approvalLink: null,
  }));
}

function initFolder() {
  return {
    "01_Договор": [],
    "02_Обмеры_и_фото": [],
    "03_Планировка": [],
    "04_Визуализация": [],
    "05_Рабочая_документация": [],
    "06_Спецификации": [],
    "07_Финальный_проект": [],
  };
}

const emptyClient = () => ({
  id: "", contractNumber: "", contractDate: new Date().toISOString().split("T")[0],
  companyName: "", directorName: "", inn: "", kpp: "", ogrn: "",
  bankAccount: "", bankName: "", bik: "", corrAccount: "",
  legalAddress: "", actualAddress: "", phone: "", email: "", whatsapp: "",
  address: "", area: "", totalPrice: "", workDays: "45",
  projectType: "residential",
  supervisionIncluded: false, supervisionCost: 0,
  status: "new", notes: "", createdAt: "",
  rating: { speed: 0, communication: 0, revisions: 0 }, // 1-5 stars
  stages: initStages(), folder: initFolder(), timeline: [],
  brief: null,
  payments: { advance50: false, advance30: false, final20: false }, // payment received flags
  specs: [], // [{id,category,name,supplier,url,price,currency,qty,unit,room,notes}]
  notifications: [], // [{id,type,message,at,read}]
});

/* ═══════════════════════════════════════════════════════════════════
   DEFAULT SUPPLIERS
   ═══════════════════════════════════════════════════════════════════ */
const SUPPLIER_CATEGORIES = {
  furniture: { label: "Мебель", icon: "🪑" },
  materials: { label: "Отделочные материалы", icon: "🧱" },
  lighting:  { label: "Освещение", icon: "💡" },
  plumbing:  { label: "Сантехника", icon: "🚿" },
  textiles:  { label: "Текстиль и декор", icon: "🎨" },
  appliances:{ label: "Техника", icon: "⚡" },
  contractor:{ label: "Подрядчик/строитель", icon: "👷" },
  other:     { label: "Другое", icon: "📦" },
};

const DEFAULT_SUPPLIERS = [
  { id: "sp1", name: "LINO Design", category: "furniture", contact: "Марат", phone: "+7 917 400 11 22", email: "info@linodesign.ru", website: "https://linodesign.ru", city: "Казань", notes: "Мебель на заказ. Дерево, МДФ, фанера. Срок 3–6 нед.", rating: 5 },
  { id: "sp2", name: "Kerama Marazzi (дилер)", category: "materials", contact: "Оксана", phone: "+7 843 555 33 44", email: "kazan@kerama.ru", website: "https://keramamarazzi.com", city: "Казань", notes: "Плитка, керамогранит. Хорошие скидки от 50 м².", rating: 4 },
  { id: "sp3", name: "SvetoPro", category: "lighting", contact: "Артём", phone: "+7 960 088 77 66", email: "artem@svetopro.ru", website: "https://svetopro.ru", city: "Москва", notes: "Дизайнерские светильники, работают с Flos, Foscarini, Artemide. Доставка 3–5 дн.", rating: 5 },
  { id: "sp4", name: "Альфа-Строй", category: "contractor", contact: "Ринат Тимершин", phone: "+7 927 400 55 66", email: "rinat@alfastroy.kzn", website: "", city: "Казань", notes: "Бригада 6 человек. Черновые + чистовые. Работаем 3 года.", rating: 4 },
  { id: "sp5", name: "ВиваТекс", category: "textiles", contact: "Юлия", phone: "+7 917 222 33 55", email: "julia@vivatex.ru", website: "https://vivatex.ru", city: "Казань", notes: "Шторы, карнизы, покрывала на заказ. Итальянские ткани.", rating: 5 },
  { id: "sp6", name: "Duravit (дилер)", category: "plumbing", contact: "Сергей", phone: "+7 843 267 88 99", email: "kazan@duravit-dealer.ru", website: "https://duravit.com", city: "Казань", notes: "Премиальная сантехника. Hansgrohe, Duravit, Villeroy&Boch.", rating: 4 },
];

/* ═══════════════════════════════════════════════════════════════════
   BRIEF QUESTIONS — residential vs commercial
   ═══════════════════════════════════════════════════════════════════ */
const BRIEF_RESIDENTIAL = [
  { id:"r_who", section:"Кто будет жить", type:"text", q:"Состав семьи (возраст, кол-во человек)", placeholder:"Напр: пара 30–35 лет, дочь 6 лет, кот" },
  { id:"r_pets", section:"Кто будет жить", type:"multi", q:"Домашние животные", options:["Нет","Кошка","Собака (маленькая)","Собака (большая)","Другое"] },
  { id:"r_style", section:"Стиль и атмосфера", type:"multi", q:"Какой стиль вам ближе?", options:["Современный/минимализм","Скандинавский","Лофт","Классика/неоклассика","Ар-деко","Прованс/кантри","Эклектика","Японский/ваби-саби","Не знаю — доверяю дизайнеру"] },
  { id:"r_colors", section:"Стиль и атмосфера", type:"text", q:"Предпочтения по цветам (желательные / нежелательные)", placeholder:"Напр: люблю тёплые бежевые, не хочу серый" },
  { id:"r_ref", section:"Стиль и атмосфера", type:"text", q:"Ссылки на референсы (Pinterest, Instagram и т.д.)", placeholder:"Вставьте ссылки или опишите словами" },
  { id:"r_mood", section:"Стиль и атмосфера", type:"single", q:"Какая атмосфера важнее?", options:["Уют и тепло","Простор и воздух","Роскошь и статус","Креатив и яркость","Спокойствие и природа"] },
  { id:"r_rooms", section:"Помещения", type:"text", q:"Какие помещения нужны? (спальни, детские, кабинет, гардеробная, постирочная и т.д.)", placeholder:"Перечислите все нужные комнаты/зоны" },
  { id:"r_kitchen", section:"Помещения", type:"single", q:"Кухня", options:["Открытая (совмещена с гостиной)","Закрытая (отдельная)","Без разницы — на усмотрение дизайнера"] },
  { id:"r_storage", section:"Помещения", type:"text", q:"Потребности в хранении (много одежды, книг, спортинвентарь и т.д.)", placeholder:"Опишите что нужно хранить" },
  { id:"r_floor", section:"Материалы и отделка", type:"multi", q:"Предпочтения по полам", options:["Паркет/инженерная доска","Ламинат","Плитка/керамогранит","Микроцемент","Ковролин","На усмотрение дизайнера"] },
  { id:"r_ceiling", section:"Материалы и отделка", type:"multi", q:"Потолки", options:["Гипсокартон с подсветкой","Натяжные","Просто покраска","Декоративные балки","На усмотрение дизайнера"] },
  { id:"r_taboo", section:"Материалы и отделка", type:"text", q:"Чего категорически НЕ хотите?", placeholder:"Напр: никакого глянца, никаких натяжных потолков, без открытых полок" },
  { id:"r_light", section:"Свет и техника", type:"multi", q:"Сценарии освещения", options:["Основной яркий свет","Вечерний/приглушённый","Акцентная подсветка","Ночной свет (коридор/санузел)","Умный дом (управление со смартфона)"] },
  { id:"r_tech", section:"Свет и техника", type:"multi", q:"Техника на кухне", options:["Встраиваемая варочная + духовка","Посудомойка","Встроенная СВЧ","Винный шкаф","Кофемашина встраиваемая","Большой холодильник side-by-side"] },
  { id:"r_bath", section:"Свет и техника", type:"multi", q:"Ванная комната", options:["Ванна","Душевая кабина","Ванна + душ","Тёплый пол","Полотенцесушитель","Биде/гигиенический душ","Двойная раковина"] },
  { id:"r_budget", section:"Бюджет", type:"single", q:"Бюджет на реализацию (ремонт + мебель + декор)", options:["До 2 млн ₽","2–5 млн ₽","5–10 млн ₽","10–20 млн ₽","Более 20 млн ₽","Пока не определён"] },
  { id:"r_priority", section:"Бюджет", type:"single", q:"На что готовы потратить больше?", options:["Качественные материалы отделки","Мебель и текстиль","Техника и освещение","Равномерно на всё"] },
  { id:"r_deadline", section:"Сроки", type:"single", q:"Желаемый срок завершения ремонта", options:["3–4 месяца","5–6 месяцев","7–12 месяцев","Не спешим","Как можно скорее"] },
  { id:"r_comment", section:"Дополнительно", type:"text", q:"Что ещё важно? Любые пожелания, страхи, мечты", placeholder:"Свободный комментарий" },
];

const BRIEF_COMMERCIAL = [
  { id:"c_type", section:"О бизнесе", type:"single", q:"Тип помещения", options:["Ресторан/кафе","Бар/кофейня","Офис","Салон красоты/клиника","Отель/гостиница","Магазин/шоурум","Коворкинг","Другое"] },
  { id:"c_brand", section:"О бизнесе", type:"text", q:"Название бренда/заведения и краткое описание концепции", placeholder:"Напр: кофейня «Зерно» — specialty coffee + коворкинг" },
  { id:"c_audience", section:"О бизнесе", type:"text", q:"Целевая аудитория (кто ваши клиенты?)", placeholder:"Напр: молодые профессионалы 25–40, фрилансеры, студенты" },
  { id:"c_competitors", section:"О бизнесе", type:"text", q:"Референсы конкурентов / заведений, которые нравятся", placeholder:"Названия или ссылки" },
  { id:"c_style", section:"Стиль и атмосфера", type:"multi", q:"Желаемый стиль", options:["Industrial/лофт","Минимализм","Скандинавский","Классика","Ар-деко/гламур","Эко/природные материалы","Восточный","Брутальный","Уютный/домашний","На усмотрение дизайнера"] },
  { id:"c_mood", section:"Стиль и атмосфера", type:"single", q:"Какое впечатление должен производить интерьер?", options:["Уют и расслабление","Энергия и динамика","Премиальность и статус","Креатив и необычность","Чистота и профессионализм"] },
  { id:"c_colors", section:"Стиль и атмосфера", type:"text", q:"Фирменные цвета бренда (если есть)", placeholder:"Напр: #2D5016 зелёный, крафт, дерево" },
  { id:"c_ref", section:"Стиль и атмосфера", type:"text", q:"Ссылки на референсы", placeholder:"Pinterest, Instagram, фото конкурентов" },
  { id:"c_zones", section:"Зонирование", type:"text", q:"Какие зоны нужны?", placeholder:"Напр: барная стойка, зал на 40 посадок, VIP-зона, кухня, подсобка, санузлы" },
  { id:"c_capacity", section:"Зонирование", type:"text", q:"Вместимость / количество посадочных мест / рабочих мест", placeholder:"Напр: 50 посадок + бар на 8" },
  { id:"c_flow", section:"Зонирование", type:"text", q:"Особые требования к потокам людей (вход/выход, кухня, персонал)", placeholder:"Раздельные потоки гостей и персонала?" },
  { id:"c_tech_req", section:"Технические требования", type:"multi", q:"Инженерные системы", options:["Вентиляция/кондиционирование","Вытяжка (кухня)","Звукоизоляция","Пожарная сигнализация","Видеонаблюдение","Контроль доступа","Wi-Fi инфраструктура"] },
  { id:"c_furniture", section:"Технические требования", type:"single", q:"Мебель", options:["На заказ по нашему проекту","Готовая — подберём из каталогов","Комбинация: заказ + каталог","У нас уже есть мебель — нужна перестановка"] },
  { id:"c_signage", section:"Дополнительно", type:"multi", q:"Вывеска и навигация", options:["Наружная вывеска","Внутренняя навигация","Меню-борды / информационные панели","Декоративные надписи/неон","Не нужно"] },
  { id:"c_budget", section:"Бюджет", type:"single", q:"Бюджет на реализацию", options:["До 3 млн ₽","3–7 млн ₽","7–15 млн ₽","15–30 млн ₽","Более 30 млн ₽","Пока не определён"] },
  { id:"c_deadline", section:"Сроки", type:"single", q:"Желаемый срок завершения", options:["2–3 месяца","4–6 месяцев","6–12 месяцев","Привязка к конкретной дате (указать в комментарии)"] },
  { id:"c_permits", section:"Дополнительно", type:"multi", q:"Согласования", options:["Нужно согласование перепланировки","Есть требования арендодателя","Есть требования ТЦ/БЦ","Пожарные/СЭС требования","Нет особых ограничений"] },
  { id:"c_comment", section:"Дополнительно", type:"text", q:"Что ещё важно?", placeholder:"Любые пожелания, дедлайны, особенности бизнеса" },
];

function buildStages(config) {
  const stages = initStages();
  config.forEach(([idx, status, files, comments, cr, assigneeId, cost]) => {
    if (idx < stages.length) {
      stages[idx].status = status;
      stages[idx].files = files || [];
      stages[idx].comments = comments || [];
      stages[idx].clientResponse = cr || null;
      stages[idx].sentToClient = ["review","approved","revision"].includes(status);
      stages[idx].updatedAt = new Date(Date.now() - Math.random() * 14 * 86400000).toISOString();
      if (assigneeId) stages[idx].assigneeId = assigneeId;
      if (cost) stages[idx].cost = cost;
    }
  });
  return stages;
}

function f(name, type, date) { return { name, type, addedAt: date, id: uid() }; }
function cm(from, text, at) { return { from, text, at }; }

const DEMO_CLIENTS = [
  // ── Client 1: Active design phase, past planning approval ──
  {
    id: "d1", contractNumber: "001", contractDate: "2026-02-15",
    companyName: "ООО «Волга Девелопмент»", directorName: "Касимов Ренат Ильдарович",
    inn: "1658247391", kpp: "165801001", ogrn: "1211600058742",
    bankAccount: "40702810962000084521", bankName: "ПАО Сбербанк", bik: "049205603", corrAccount: "30101810600000000603",
    legalAddress: "420015, г. Казань, ул. Декабристов, д. 186, оф. 412",
    actualAddress: "420015, г. Казань, ул. Декабристов, д. 186, оф. 412",
    phone: "+7 917 265 48 90", email: "kasimov@volgadev.ru", whatsapp: "+7 917 265 48 90",
    address: "г. Казань, ул. Островского, д. 67, кв. 145", area: "127",
    totalPrice: "508000", workDays: "55", status: "visualization",
    projectType: "residential",
    notes: "Премиальный проект. Modern luxury + ар-деко. Бюджет реализации ~8 млн. Клиент решительный, согласовывает быстро.",
    createdAt: "2026-02-15T10:00:00Z",
    brief: {
      r_who: "Семейная пара 38 и 35 лет, сын 12 лет. Часто принимают гостей.",
      r_pets: ["Нет"],
      r_style: ["Ар-деко", "Современный/минимализм"],
      r_colors: "Тёплые: слоновая кость, золото, антрацит. Не хочу холодные серо-голубые.",
      r_ref: "https://pin.it/abc123 — подборка modern luxury интерьеров",
      r_mood: "Роскошь и статус",
      r_rooms: "Гостиная-кухня, мастер-спальня с гардеробной, детская-подростковая с рабочей зоной, кабинет-трансформер, 2 санузла, постирочная",
      r_kitchen: "Открытая (совмещена с гостиной)",
      r_storage: "Большая гардеробная в спальне, встроенные шкафы в коридоре, кладовая",
      r_floor: ["Паркет/инженерная доска", "Плитка/керамогранит"],
      r_ceiling: ["Гипсокартон с подсветкой"],
      r_taboo: "Никакого ламината, натяжных потолков, дешёвых смесителей. Без кричащих цветов.",
      r_light: ["Основной яркий свет", "Вечерний/приглушённый", "Акцентная подсветка", "Умный дом (управление со смартфона)"],
      r_tech: ["Встраиваемая варочная + духовка", "Посудомойка", "Встроенная СВЧ", "Винный шкаф", "Кофемашина встраиваемая"],
      r_bath: ["Ванна + душ", "Тёплый пол", "Биде/гигиенический душ", "Двойная раковина"],
      r_budget: "5–10 млн ₽",
      r_priority: "Качественные материалы отделки",
      r_deadline: "5–6 месяцев",
      r_comment: "Хотим чтобы друзья заходили и говорили «вау». Но при этом чтобы было уютно жить, а не как в музее."
    },
    stages: buildStages([
      [0, "approved", [f("Договор_001_подписан.pdf","pdf","2026-02-15T10:00:00Z")], [cm("designer","Договор подписан, аванс получен.","2026-02-15T10:30:00Z")], { action: "approved", at: "2026-02-15T10:00:00Z" }, "tm6", 0],
      [1, "approved", [], [cm("designer","Бриф заполнен клиентом полностью.","2026-02-16T12:00:00Z")], { action: "approved", at: "2026-02-16T12:00:00Z" }, "tm6", 0],
      [2, "approved", [f("обмерный_план_v1.pdf","pdf","2026-02-18T14:00:00Z"), f("обмеры_кухня_деталь.pdf","pdf","2026-02-18T14:10:00Z")],
        [cm("designer","Обмеры завершены. Несущая стена между кухней и гостиной.","2026-02-18T14:30:00Z"),
         cm("client","Всё верно, утверждаю.","2026-02-19T09:15:00Z")],
        { action: "approved", comment: "Всё верно, утверждаю.", at: "2026-02-19T09:15:00Z" }, "tm5", 8000],
      [3, "approved",
        [f("фото_гостиная_01.jpg","image","2026-02-18T11:00:00Z"), f("фото_гостиная_02.jpg","image","2026-02-18T11:01:00Z"),
         f("фото_кухня_01.jpg","image","2026-02-18T11:02:00Z"), f("фото_кухня_02.jpg","image","2026-02-18T11:03:00Z"),
         f("фото_спальня_01.jpg","image","2026-02-18T11:04:00Z"), f("фото_санузел_01.jpg","image","2026-02-18T11:05:00Z"),
         f("фото_коридор_01.jpg","image","2026-02-18T11:06:00Z"), f("фото_вид_из_окна.jpg","image","2026-02-18T11:07:00Z")],
        [cm("designer","Фотофиксация: 8 фото. Черновая отделка, стяжка, штукатурка.","2026-02-18T11:30:00Z")],
        { action: "approved", at: "2026-02-18T12:00:00Z" }, "tm5", 0],
      [4, "approved", [f("планировка_вариант1.pdf","pdf","2026-02-22T11:00:00Z"), f("планировка_v1_3d.jpg","image","2026-02-22T11:05:00Z")],
        [cm("designer","Вариант 1: открытая кухня-гостиная, 2 спальни, гардеробная, постирочная.","2026-02-22T11:30:00Z"),
         cm("client","Интересно, но хочу вариант с кабинетом.","2026-02-23T10:00:00Z")],
        { action: "approved", at: "2026-02-25T14:00:00Z" }, "tm2", 0],
      [5, "approved", [f("планировка_вариант2.pdf","pdf","2026-02-24T16:00:00Z")],
        [cm("designer","Вариант 2: кухня-гостиная + кабинет с трансформируемой перегородкой.","2026-02-24T16:30:00Z"),
         cm("client","Нравится вариант 1, но с перегородкой из второго.","2026-02-25T11:00:00Z")],
        null, "tm2", 0],
      [6, "approved", [f("планировка_ФИНАЛ.pdf","pdf","2026-02-26T10:00:00Z"), f("план_демонтажа.pdf","pdf","2026-02-26T10:05:00Z"), f("план_монтажа.pdf","pdf","2026-02-26T10:10:00Z")],
        [cm("designer","Финальная планировка: вариант 1 + кабинет из варианта 2. Планы демонтажа и монтажа.","2026-02-26T10:30:00Z"),
         cm("client","Идеально! Утверждаю.","2026-02-27T09:00:00Z")],
        { action: "approved", comment: "Идеально! Утверждаю.", at: "2026-02-27T09:00:00Z" }, "tm2", 0],
      [7, "approved", [f("мебель_план_v2.pdf","pdf","2026-03-01T16:00:00Z"), f("мебель_спецификация.pdf","pdf","2026-03-01T16:05:00Z")],
        [cm("designer","Расстановка мебели. Остров 1.5×0.8.","2026-03-01T16:30:00Z"), cm("client","Утверждаю!","2026-03-02T14:00:00Z")],
        { action: "approved", comment: "Утверждаю!", at: "2026-03-02T14:00:00Z" }, "tm2", 0],
      [8, "approved", [f("мудборд_modern_luxury.pdf","pdf","2026-03-05T10:00:00Z"), f("палитра_материалы.jpg","image","2026-03-05T10:05:00Z")],
        [cm("designer","Мудборд: мрамор + латунь + тёмное дерево + бархат. Палитра: слоновая кость, антрацит, золото.","2026-03-05T10:30:00Z"),
         cm("client","Нравится! Больше бархата в спальне.","2026-03-06T11:00:00Z"),
         cm("designer","Учту в визуализации.","2026-03-06T12:00:00Z")],
        { action: "approved", comment: "Утверждаю мудборд", at: "2026-03-06T15:00:00Z" }, "tm1", 0],
      [9, "review",
        [f("viz_гостиная_01.jpg","image","2026-03-12T11:00:00Z"), f("viz_гостиная_02.jpg","image","2026-03-12T11:01:00Z"),
         f("viz_кухня_01.jpg","image","2026-03-12T11:02:00Z"), f("viz_спальня_01.jpg","image","2026-03-12T11:03:00Z")],
        [cm("designer","Визуализации: гостиная (2 ракурса), кухня, спальня. Бархатные акценты как договаривались.","2026-03-12T11:30:00Z")],
        null, "tm3", 20000],
      [10, "pending", [], [], null, "tm3", 0],
    ]),
    folder: {
      "01_Договор": [f("Договор_001_подписан.pdf","pdf","2026-02-15T10:00:00Z")],
      "02_Обмеры_и_фото": [f("обмерный_план_v1.pdf","pdf","2026-02-18T14:00:00Z"), f("фото_гостиная_01.jpg","image","2026-02-18T11:00:00Z"), f("фото_кухня_01.jpg","image","2026-02-18T11:02:00Z"), f("фото_спальня_01.jpg","image","2026-02-18T11:04:00Z"), f("фото_санузел_01.jpg","image","2026-02-18T11:05:00Z")],
      "03_Планировка": [f("планировка_ФИНАЛ.pdf","pdf","2026-02-26T10:00:00Z"), f("план_демонтажа.pdf","pdf","2026-02-26T10:05:00Z"), f("план_монтажа.pdf","pdf","2026-02-26T10:10:00Z"), f("мебель_план_v2.pdf","pdf","2026-03-01T16:00:00Z")],
      "04_Визуализация": [f("мудборд_modern_luxury.pdf","pdf","2026-03-05T10:00:00Z"), f("viz_гостиная_01.jpg","image","2026-03-12T11:00:00Z"), f("viz_кухня_01.jpg","image","2026-03-12T11:02:00Z"), f("viz_спальня_01.jpg","image","2026-03-12T11:03:00Z")],
      "05_Рабочая_документация": [],
      "06_Спецификации": [],
      "07_Финальный_проект": [],
    },
    rating: { speed: 5, communication: 5, revisions: 2 },
    specs: [
      { id:"sp01",category:"furniture",name:"Диван угловой Minotti Hamilton",supplier:"LINO Design",supplierId:"sp1",url:"https://minotti.com/hamilton",price:12500,currency:"EUR",qty:1,unit:"шт",room:"Гостиная",notes:"Обивка: бархат антрацит" },
      { id:"sp02",category:"furniture",name:"Обеденный стол Cattelan Italia",supplier:"LINO Design",supplierId:"sp1",url:"https://cattelanitalia.com/skorpio",price:4800,currency:"EUR",qty:1,unit:"шт",room:"Кухня-гостиная",notes:"Столешница мрамор Calacatta" },
      { id:"sp03",category:"lighting",name:"Люстра Flos IC S2",supplier:"SvetoPro",supplierId:"sp3",url:"https://flos.com/ic-lights-s2",price:890,currency:"EUR",qty:3,unit:"шт",room:"Гостиная",notes:"Латунь, 3 штуки над обеденной зоной" },
      { id:"sp04",category:"materials",name:"Керамогранит Marazzi Grande Marble 120×60",supplier:"Kerama Marazzi (дилер)",supplierId:"sp2",url:"https://keramamarazzi.com/grande-marble",price:4200,currency:"RUB",qty:28,unit:"м²",room:"Санузел мастер",notes:"Calacatta Lux, полировка" },
      { id:"sp05",category:"materials",name:"Паркет инженерный дуб Coswick",supplier:"",supplierId:"",url:"https://coswick.com/oak-aged-gold",price:6800,currency:"RUB",qty:85,unit:"м²",room:"Все помещения",notes:"Дуб натур, масло, ширина 190мм" },
      { id:"sp06",category:"plumbing",name:"Ванна Duravit DuraSquare 185×85",supplier:"Duravit (дилер)",supplierId:"sp6",url:"https://duravit.com/durasquare",price:2200,currency:"EUR",qty:1,unit:"шт",room:"Санузел мастер",notes:"Встраиваемая, белый акрил" },
      { id:"sp07",category:"textiles",name:"Шторы блэкаут двойные",supplier:"ВиваТекс",supplierId:"sp5",url:"",price:18000,currency:"RUB",qty:5,unit:"комплект",room:"Спальня + гостиная",notes:"Ткань Dedar, пошив + карнизы" },
      { id:"sp08",category:"appliances",name:"Варочная Miele KM 7564 FL",supplier:"",supplierId:"",url:"https://miele.ru/km7564fl",price:189000,currency:"RUB",qty:1,unit:"шт",room:"Кухня",notes:"Индукция, 4 зоны, FlexInduction" },
    ],
    notifications: [],
    timeline: [
      { id: "t01", at: "2026-02-15T10:00:00Z", action: "contract_signed", stageId: "contract", stageName: "Подписание договора", detail: "Договор подписан, аванс 254 000 ₽ получен" },
      { id: "t02", at: "2026-02-18T14:30:00Z", action: "client_approved", stageId: "measurements", stageName: "Обмеры", detail: "Обмеры утверждены клиентом" },
      { id: "t03", at: "2026-02-18T12:00:00Z", action: "client_approved", stageId: "photofixation", stageName: "Фотофиксация", detail: "8 фото загружены и приняты" },
      { id: "t04", at: "2026-02-27T09:00:00Z", action: "client_approved", stageId: "planning_final", stageName: "Финальная планировка", detail: "Планировка утверждена" },
      { id: "t05", at: "2026-03-02T14:00:00Z", action: "client_approved", stageId: "furniture", stageName: "Расстановка мебели", detail: "Утверждено" },
      { id: "t06", at: "2026-03-06T15:00:00Z", action: "client_approved", stageId: "moodboard", stageName: "Мудборд", detail: "Концепция стиля утверждена" },
      { id: "t07", at: "2026-03-12T11:30:00Z", action: "sent_for_review", stageId: "viz_main", stageName: "3D-визуализация", detail: "Отправлено на согласование" },
    ],
  },

  // ── Client 2: Planning phase, revision requested ──
  {
    id: "d2", contractNumber: "002", contractDate: "2026-01-20",
    companyName: "ИП Хабибуллина А.Р.", directorName: "Хабибуллина Алия Рафаэлевна",
    inn: "165912847562", kpp: "", ogrn: "321169000127845",
    bankAccount: "40802810200000045892", bankName: "Банк «Точка» ПАО «ФК Открытие»", bik: "044525999", corrAccount: "30101810845250000999",
    legalAddress: "420111, г. Казань, ул. Пушкина, д. 52, кв. 18",
    actualAddress: "420111, г. Казань, ул. Пушкина, д. 52, кв. 18",
    phone: "+7 960 045 31 77", email: "aliya.kh@gmail.com", whatsapp: "+7 960 045 31 77",
    address: "г. Казань, ЖК «Sunrise City», корп. 3, кв. 78", area: "68",
    totalPrice: "204000", workDays: "35", status: "planning",
    projectType: "residential",
    notes: "Молодая семья, 2 детей (5 и 8 лет). Сканди + яркие акценты в детской. Бюджет эконом+.",
    brief: { r_who: "Пара 32 и 30 лет, дочь 8 лет, сын 5 лет", r_pets: ["Кошка"], r_style: ["Скандинавский"], r_mood: "Уют и тепло", r_rooms: "Гостиная-кухня, 2 детские, спальня, санузел, прихожая с хранением", r_kitchen: "Открытая (совмещена с гостиной)", r_budget: "2–5 млн ₽", r_deadline: "3–4 месяца", r_comment: "Главное — чтобы было практично с двумя маленькими детьми и котом. Ничего маркого!" },
    createdAt: "2026-01-20T09:00:00Z",
    stages: buildStages([
      [0, "approved", [f("Договор_002.pdf","pdf","2026-01-20T09:00:00Z")], [], { action: "approved", at: "2026-01-20T09:00:00Z" }],
      [1, "approved", [], [cm("designer","Бриф заполнен.","2026-01-21T14:00:00Z")], { action: "approved", at: "2026-01-21T14:00:00Z" }],
      [2, "approved", [f("обмеры_sunrise.pdf","pdf","2026-01-25T12:00:00Z")], [cm("client","Принято!","2026-01-26T10:00:00Z")], { action: "approved", at: "2026-01-26T10:00:00Z" }],
      [3, "approved",
        [f("фото_прихожая.jpg","image","2026-01-25T10:00:00Z"), f("фото_гостиная.jpg","image","2026-01-25T10:01:00Z"),
         f("фото_кухня.jpg","image","2026-01-25T10:02:00Z"), f("фото_детская.jpg","image","2026-01-25T10:03:00Z"),
         f("фото_спальня.jpg","image","2026-01-25T10:04:00Z"), f("фото_санузел.jpg","image","2026-01-25T10:05:00Z")],
        [cm("designer","Фотофиксация 6 помещений. Чистовая отделка от застройщика.","2026-01-25T10:30:00Z")],
        { action: "approved", at: "2026-01-25T11:00:00Z" }],
      [4, "approved", [f("планировка_v1.pdf","pdf","2026-01-30T14:00:00Z")], [cm("designer","Вариант 1: детские раздельные, кухня-гостиная объединены.","2026-01-30T14:30:00Z")], { action: "approved", at: "2026-02-01T10:00:00Z" }],
      [5, "approved", [f("планировка_v2.pdf","pdf","2026-02-02T09:00:00Z")], [cm("designer","Вариант 2: одна большая детская + кабинет-зона.","2026-02-02T09:30:00Z")], { action: "approved", at: "2026-02-03T10:00:00Z" }],
      [6, "revision",
        [f("планировка_финал_v1.pdf","pdf","2026-02-05T11:00:00Z")],
        [cm("designer","Финальная планировка на основе варианта 1.","2026-02-05T11:30:00Z"),
         cm("client","Хорошо, но рабочую зону в детской у окна + перенести вход в ванную.","2026-02-06T20:15:00Z")],
        { action: "revision", comment: "Рабочую зону в детской у окна + перенести вход в ванную.", at: "2026-02-06T20:15:00Z" }],
    ]),
    folder: {
      "01_Договор": [f("Договор_002.pdf","pdf","2026-01-20T09:00:00Z")],
      "02_Обмеры_и_фото": [f("обмеры_sunrise.pdf","pdf","2026-01-25T12:00:00Z"), f("фото_прихожая.jpg","image","2026-01-25T10:00:00Z"), f("фото_гостиная.jpg","image","2026-01-25T10:01:00Z"), f("фото_кухня.jpg","image","2026-01-25T10:02:00Z"), f("фото_детская.jpg","image","2026-01-25T10:03:00Z"), f("фото_спальня.jpg","image","2026-01-25T10:04:00Z")],
      "03_Планировка": [f("планировка_v1.pdf","pdf","2026-01-30T14:00:00Z"), f("планировка_v2.pdf","pdf","2026-02-02T09:00:00Z")],
      "04_Визуализация": [], "05_Рабочая_документация": [], "06_Спецификации": [], "07_Финальный_проект": [],
    },
    timeline: [
      { id: "h1", at: "2026-01-20T09:00:00Z", action: "contract_signed", stageId: "contract", stageName: "Договор", detail: "Договор подписан, аванс 102 000 ₽" },
      { id: "h2", at: "2026-01-26T10:00:00Z", action: "client_approved", stageId: "measurements", stageName: "Обмеры", detail: "Утверждено" },
      { id: "h3", at: "2026-02-06T20:15:00Z", action: "client_revision", stageId: "planning_final", stageName: "Финальная планировка", detail: "Правки: рабочая зона у окна + вход в ванную" },
    ],
  },

  // ── Client 3: Just started ──
  {
    id: "d3", contractNumber: "003", contractDate: "2026-03-01",
    companyName: "ООО «Гранд Отель Казань»", directorName: "Шакиров Тимур Маратович",
    inn: "1659184726", kpp: "165901001", ogrn: "1241600092145",
    bankAccount: "40702810500000071234", bankName: "АО «Альфа-Банк»", bik: "044525593", corrAccount: "30101810200000000593",
    legalAddress: "420012, г. Казань, ул. Бутлерова, д. 31", actualAddress: "420012, г. Казань, ул. Бутлерова, д. 31",
    phone: "+7 843 267 55 00", email: "shakirov@grandhotelkazan.ru", whatsapp: "+7 917 888 55 00",
    address: "г. Казань, ул. Баумана, д. 19/8, лобби + ресторан", area: "340",
    totalPrice: "1360000", workDays: "75", status: "measurements",
    projectType: "commercial",
    notes: "Коммерческий проект — лобби и ресторан отеля. Современная классика + татарские мотивы. Дедлайн — сентябрь.",
    brief: { c_type: "Отель/гостиница", c_brand: "Гранд Отель Казань — 4-звёздочный отель в историческом центре, редизайн лобби и ресторана", c_audience: "Бизнес-туристы, пары 30–55 лет, свадебные банкеты", c_style: ["Классика","Ар-деко/гламур"], c_mood: "Премиальность и статус", c_colors: "Бордо, золото, мрамор, тёмное дерево", c_zones: "Лобби: ресепшн + лаунж-зона + бар. Ресторан: основной зал на 80 мест + VIP-кабинет на 12", c_budget: "15–30 млн ₽", c_deadline: "4–6 месяцев", c_comment: "Обязательно учесть татарский орнамент в декоре — тонко, современно, не этнографический музей" },
    createdAt: "2026-03-01T11:00:00Z",
    stages: buildStages([
      [0, "approved", [f("Договор_003.pdf","pdf","2026-03-01T11:00:00Z")], [], { action: "approved", at: "2026-03-01T11:00:00Z" }],
      [1, "approved", [], [cm("designer","Бриф заполнен: отель, лобби + ресторан.","2026-03-02T16:00:00Z")], { action: "approved", at: "2026-03-02T16:00:00Z" }],
      [2, "in_progress", [f("обмеры_лобби_черновик.pdf","pdf","2026-03-10T09:00:00Z")],
        [cm("designer","Обмеры лобби готовы, ресторан замеряем в четверг.","2026-03-10T09:30:00Z")], null],
    ]),
    folder: {
      "01_Договор": [f("Договор_003.pdf","pdf","2026-03-01T11:00:00Z")],
      "02_Обмеры_и_фото": [f("обмеры_лобби_черновик.pdf","pdf","2026-03-10T09:00:00Z")],
      "03_Планировка": [], "04_Визуализация": [], "05_Рабочая_документация": [], "06_Спецификации": [], "07_Финальный_проект": [],
    },
    timeline: [
      { id: "g1", at: "2026-03-01T11:00:00Z", action: "contract_signed", stageId: "contract", stageName: "Договор", detail: "Договор подписан, аванс 680 000 ₽" },
      { id: "g2", at: "2026-03-10T09:30:00Z", action: "file_added", stageId: "measurements", stageName: "Обмеры", detail: "Черновые обмеры лобби загружены" },
    ],
  },

  // ── Client 4: Fully completed ──
  {
    id: "d4", contractNumber: "004", contractDate: "2025-10-05",
    companyName: "Сафина Лейла и Марсель", directorName: "Сафин Марсель Рустемович",
    inn: "", kpp: "", ogrn: "", bankAccount: "", bankName: "", bik: "", corrAccount: "",
    legalAddress: "", actualAddress: "г. Казань, ул. Чистопольская, д. 72, кв. 201",
    phone: "+7 987 412 63 50", email: "safiny.family@yandex.ru", whatsapp: "+7 987 412 63 50",
    address: "г. Казань, ул. Чистопольская, д. 72, кв. 201", area: "95",
    totalPrice: "332500", workDays: "45", status: "completed",
    projectType: "residential",
    notes: "Проект завершён, все этапы утверждены. Ремонт идёт. Очень довольны — обещали рекомендации.",
    brief: { r_who: "Пара 40 лет", r_style: ["Современный/минимализм","Скандинавский"], r_mood: "Простор и воздух", r_budget: "2–5 млн ₽" },
    createdAt: "2025-10-05T10:00:00Z",
    stages: buildStages(
      Array.from({ length: PROJECT_STAGES.length }, (_, i) => [i, "approved",
        [f(`${PROJECT_STAGES[i].name.replace(/\s/g,"_")}_финал.pdf`,"pdf", new Date(2025, 9, 8 + i * 2).toISOString())],
        [], { action: "approved", at: new Date(2025, 9, 9 + i * 2).toISOString() }])
    ),
    folder: {
      "01_Договор": [f("Договор_004.pdf","pdf","2025-10-05T10:00:00Z")],
      "02_Обмеры_и_фото": [f("обмеры.pdf","pdf","2025-10-08T10:00:00Z"), f("фото_все.zip","other","2025-10-08T10:00:00Z")],
      "03_Планировка": [f("планировка_финал.pdf","pdf","2025-10-18T10:00:00Z")],
      "04_Визуализация": [f("viz_all_rooms.pdf","pdf","2025-10-28T10:00:00Z")],
      "05_Рабочая_документация": [f("рабочая_док_полный.pdf","pdf","2025-11-10T10:00:00Z")],
      "06_Спецификации": [f("спек_мебель.pdf","pdf","2025-11-14T10:00:00Z"), f("спек_материалы.pdf","pdf","2025-11-14T10:00:00Z")],
      "07_Финальный_проект": [f("ПРОЕКТ_Сафины_финал.pdf","pdf","2025-11-20T10:00:00Z")],
    },
    timeline: [
      { id: "s1", at: "2025-10-05T10:00:00Z", action: "contract_signed", stageId: "contract", stageName: "Договор", detail: "Договор подписан" },
      { id: "s2", at: "2025-11-20T16:00:00Z", action: "completed", stageId: "handover", stageName: "Передача проекта", detail: "Проект передан клиенту" },
    ],
  },

  // ── Client 5: Brand new ──
  {
    id: "d5", contractNumber: "005", contractDate: "2026-03-25",
    companyName: "ИП Галеев Р.Н. (кофейня «Зерно»)", directorName: "Галеев Руслан Наилевич",
    inn: "165014928374", kpp: "", ogrn: "324169000198456",
    bankAccount: "40802810700000098712", bankName: "АО «Тинькофф Банк»", bik: "044525974", corrAccount: "30101810145250000974",
    legalAddress: "420073, г. Казань, ул. Габдуллы Тукая, д. 91а",
    actualAddress: "420073, г. Казань, ул. Габдуллы Тукая, д. 91а",
    phone: "+7 960 033 81 22", email: "ruslan@zerno.coffee", whatsapp: "+7 960 033 81 22",
    address: "г. Казань, ул. Карла Маркса, д. 23, пом. 1 этаж", area: "82",
    totalPrice: "287000", workDays: "40", status: "new",
    projectType: "commercial",
    notes: "Кофейня в центре. Industrial loft + тёплое дерево. Барная зона, коворкинг, мини-сцена для акустики.",
    brief: {
      c_type: "Бар/кофейня",
      c_brand: "«Зерно» — specialty coffee третьей волны + коворкинг-зона. Обжарка на месте, виниловые пластинки, акустические вечера по пятницам.",
      c_audience: "Молодые профессионалы 22–40, фрилансеры, IT-специалисты, студенты творческих вузов",
      c_competitors: "Скуратов Кофе (Москва), Surf Coffee, Camera Obscura (Казань). Нравится как у Скуратова — минимализм, но теплее.",
      c_style: ["Industrial/лофт", "Эко/природные материалы"],
      c_mood: "Уют и расслабление",
      c_colors: "Крафт, тёмное дерево, матовый чёрный, тёплый белый. Акценты — терракота.",
      c_ref: "https://pin.it/coffeeshop — моя подборка вдохновения",
      c_zones: "Барная стойка с витриной + зона обжарки за стеклом (3м²) + основной зал + коворкинг-зона у окна с розетками + мини-сцена 2×2м + подсобка + санузел",
      c_capacity: "28 посадок основной зал + 8 за барной стойкой + 10 коворкинг = 46 мест",
      c_flow: "Вход один — для всех. Подсобка и склад через дверь за стойкой. Санузел в конце зала.",
      c_tech_req: ["Вентиляция/кондиционирование", "Звукоизоляция", "Wi-Fi инфраструктура"],
      c_furniture: "Комбинация: заказ + каталог",
      c_signage: ["Наружная вывеска", "Декоративные надписи/неон"],
      c_budget: "3–7 млн ₽",
      c_deadline: "4–6 месяцев",
      c_permits: ["Есть требования арендодателя", "Пожарные/СЭС требования"],
      c_comment: "Хочу чтобы люди заходили за кофе, а оставались работать на весь день. Атмосфера — как у друга дома, только с лучшим кофе в городе. Обязательно сцена для акустических вечеров!"
    },
    createdAt: "2026-03-25T14:00:00Z",
    stages: initStages(),
    folder: initFolder(),
    timeline: [{ id: "z1", at: "2026-03-25T14:00:00Z", action: "created", stageId: null, stageName: null, detail: "Заявка получена, договор на согласовании" }],
  },
];

/* ═══════════════════════════════════════════════════════════════════
   CSS
   ═══════════════════════════════════════════════════════════════════ */
const S = STUDIO; // shorthand
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
html{font-size:15px}
input,select,textarea,button{font-family:inherit}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideR{from{opacity:0;transform:translateX(-16px)}to{opacity:1;transform:translateX(0)}}
@keyframes toast{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}
.au{animation:fadeUp .4s ease-out both}
.ai{animation:fadeIn .3s ease-out both}
.asl{animation:slideR .35s ease-out both}
input:focus,select:focus,textarea:focus{outline:none;border-color:${S.primary}!important;box-shadow:0 0 0 3px ${S.primary}15}
button{cursor:pointer;transition:all .15s ease}
button:hover{filter:brightness(1.08)}
button:active{transform:scale(.97)}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:${S.borderLight};border-radius:3px}
.hovrow{transition:background .12s ease}
.hovrow:hover{background:${S.surfaceLight}!important}
.hovcard{transition:all .2s ease}
.hovcard:hover{border-color:${S.borderLight}!important;transform:translateY(-1px);box-shadow:0 4px 16px rgba(0,0,0,.06)}
.glow{box-shadow:0 1px 3px rgba(0,0,0,.04),0 0 0 1px ${S.border}}
.studio-logo{font-family:'Cormorant Garamond',serif;font-weight:700;letter-spacing:3px;text-transform:uppercase}
`;

/* Team member avatar component */
function TeamAvatar({ member, size = 28 }) {
  if (!member) return null;
  const role = ROLES[member.role] || {};
  return (
    <div title={`${member.name} · ${role.label || ""}`} style={{
      width: size, height: size, borderRadius: size / 2,
      background: `${role.color || "#555"}25`,
      border: `2px solid ${role.color || "#555"}60`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.35, fontWeight: 700, color: role.color || "#aaa",
      flexShrink: 0, cursor: "default",
    }}>{member.avatar || member.name[0]}</div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MICRO COMPONENTS
   ═══════════════════════════════════════════════════════════════════ */
function Toast({ msg, type }) {
  if (!msg) return null;
  const bg = { error: "#7f1d1d", info: "#1e3a5f", success: "#14532d" }[type] || "#14532d";
  const bc = { error: "#b91c1c", info: "#2563eb", success: "#16a34a" }[type] || "#16a34a";
  return <div style={{ position:"fixed",top:20,right:20,zIndex:9999,background:bg,border:`1px solid ${bc}`,color:"#fff",padding:"14px 22px",borderRadius:14,fontSize:13,fontWeight:600,boxShadow:"0 12px 40px rgba(0,0,0,.5)",animation:"toast .3s ease-out both" }}>{msg}</div>;
}

function Btn({ children, variant="primary", size="md", icon, ...p }) {
  const vs = { primary:{background:`linear-gradient(135deg,${S.primary},${S.primaryDark})`,color:"#fff",border:"none"}, secondary:{background:S.surfaceLight,color:S.text,border:`1px solid ${S.borderLight}`}, ghost:{background:"transparent",color:S.textMuted,border:`1px solid ${S.border}`}, danger:{background:"#450a0a",color:"#fca5a5",border:"1px solid #7f1d1d"}, success:{background:"#052e16",color:"#86efac",border:"1px solid #166534"} };
  const ss = { sm:{padding:"6px 12px",fontSize:12,borderRadius:8}, md:{padding:"10px 18px",fontSize:13,borderRadius:10}, lg:{padding:"12px 24px",fontSize:14,borderRadius:12} };
  return <button {...p} style={{...vs[variant],...ss[size],fontWeight:600,display:"inline-flex",alignItems:"center",gap:6,whiteSpace:"nowrap",...p.style}}>{icon&&<span style={{fontSize:size==="sm"?13:15}}>{icon}</span>}{children}</button>;
}

function Badge({ label, color, bg }) {
  return <span style={{ display:"inline-flex",alignItems:"center",padding:"3px 10px",borderRadius:6,fontSize:11,fontWeight:700,background:bg||`${color}18`,color,letterSpacing:".2px" }}>{label}</span>;
}

function Input({ label, value, onChange, type="text", span=1, rows, placeholder, ...rest }) {
  const s = { width:"100%",background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:14,resize:rows?"vertical":undefined,minHeight:rows?rows*26:undefined };
  return (
    <div style={{ gridColumn:`span ${span}` }}>
      {label && <label style={{ fontSize:11,fontWeight:600,color:S.textMuted,marginBottom:5,display:"block",textTransform:"uppercase",letterSpacing:".4px" }}>{label}</label>}
      {rows ? <textarea value={value||""} onChange={e=>onChange(e.target.value)} style={s} rows={rows} placeholder={placeholder} {...rest}/> : <input type={type} value={value||""} onChange={e=>onChange(e.target.value)} style={s} placeholder={placeholder} {...rest}/>}
    </div>
  );
}

function Section({ title, children, cols=2, icon }) {
  return (
    <div>
      <div style={{ fontSize:13,fontWeight:700,color:"#b45309",marginBottom:16,paddingBottom:10,borderBottom:`1px solid ${S.border}`,display:"flex",alignItems:"center",gap:8 }}>{icon&&<span>{icon}</span>}{title}</div>
      <div style={{ display:"grid",gridTemplateColumns:`repeat(${cols},1fr)`,gap:"14px 18px" }}>{children}</div>
    </div>
  );
}

function InfoBlock({ title, items }) {
  return (
    <div style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,padding:"18px 20px" }}>
      <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,marginBottom:14,textTransform:"uppercase",letterSpacing:".4px" }}>{title}</div>
      <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
        {items.map(([l,v,hl],i)=>(
          <div key={i} style={{ display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:8 }}>
            <span style={{ fontSize:12,color:S.textMuted,flexShrink:0 }}>{l}</span>
            <span style={{ fontSize:hl?17:13,fontWeight:hl?800:500,color:hl?"#b45309":"#d6d3d1",textAlign:"right",fontFamily:hl?"'JetBrains Mono'":"inherit",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{v||"—"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   BRIEF EDITOR — interactive questionnaire for the client
   ═══════════════════════════════════════════════════════════════════ */
function BriefEditor({ client, onUpdate, onClose, isClientView = false }) {
  const questions = client.projectType === "commercial" ? BRIEF_COMMERCIAL : BRIEF_RESIDENTIAL;
  const [answers, setAnswers] = useState(client.brief || {});
  const [saved, setSaved] = useState(false);

  const sections = [...new Set(questions.map(q => q.section))];
  const answered = questions.filter(q => {
    const a = answers[q.id];
    return a && (typeof a === "string" ? a.trim() : a.length > 0);
  }).length;
  const pct = Math.round((answered / questions.length) * 100);

  function setAnswer(id, val) {
    setAnswers(prev => ({ ...prev, [id]: val }));
    setSaved(false);
  }

  function toggleMulti(id, option) {
    const current = answers[id] || [];
    const next = current.includes(option) ? current.filter(o => o !== option) : [...current, option];
    setAnswer(id, next);
  }

  function handleSave() {
    onUpdate({ ...client, brief: answers });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  // Client-facing light theme wrapper
  const Wrapper = isClientView ? ({ children }) => (
    <div className="ai" style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,.7)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 720, maxHeight: "90vh", overflow: "auto", background: "#fafaf9", borderRadius: 20, color: "#1c1917" }}>
        <div style={{ padding: "28px 32px 20px", borderBottom: "1px solid #e7e5e4", background: "linear-gradient(135deg,#fffbeb,#fef3c7)", borderRadius: "20px 20px 0 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#92400e", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 6 }}>
                {client.projectType === "commercial" ? "Бриф — коммерческое помещение" : "Бриф — жилой интерьер"}
              </div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>Расскажите о вашем проекте</div>
              <div style={{ fontSize: 13, color: "#78716c", marginTop: 4 }}>Договор №{client.contractNumber} · Заполнено {pct}%</div>
            </div>
            <button onClick={onClose} style={{ background: "#fff", border: "1px solid #d6d3d1", borderRadius: 8, width: 32, height: 32, fontSize: 16, cursor: "pointer", color: "#78716c", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
          </div>
          <div style={{ height: 4, background: "#e7e5e4", borderRadius: 2, marginTop: 16, overflow: "hidden" }}>
            <div style={{ height: "100%", background: "#b45309", width: `${pct}%`, borderRadius: 2, transition: "width .3s" }} />
          </div>
        </div>
        <div style={{ padding: "24px 32px" }}>{children}</div>
        <div style={{ padding: "16px 32px 28px", borderTop: "1px solid #e7e5e4", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, color: saved ? "#16a34a" : "#a8a29e", fontWeight: 600 }}>{saved ? "✓ Сохранено!" : `${answered} из ${questions.length} вопросов`}</span>
          <button onClick={handleSave} style={{ padding: "12px 28px", borderRadius: 12, border: "none", background: "#b45309", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Сохранить ответы</button>
        </div>
      </div>
    </div>
  ) : ({ children }) => <>{children}</>;

  const renderQuestion = (q, lightMode) => {
    const val = answers[q.id];
    const base = lightMode
      ? { background: "#fff", border: "1px solid #e7e5e4", borderRadius: 12, padding: "16px 20px", marginBottom: 12 }
      : { background: S.surfaceLight, border: `1px solid ${S.border}`, borderRadius: 12, padding: "16px 20px", marginBottom: 10 };
    const labelColor = lightMode ? "#1c1917" : "#d6d3d1";
    const subColor = lightMode ? "#78716c" : "#57534e";

    return (
      <div key={q.id} style={base}>
        <div style={{ fontSize: 13, fontWeight: 700, color: labelColor, marginBottom: 8 }}>{q.q}</div>
        {q.type === "text" && (
          <textarea value={val || ""} onChange={e => setAnswer(q.id, e.target.value)} placeholder={q.placeholder || ""} style={{
            width: "100%", minHeight: 56, padding: "10px 12px", borderRadius: 8, fontSize: 13, resize: "vertical", fontFamily: "inherit",
            border: lightMode ? "1px solid #d6d3d1" : "1px solid #292524",
            background: lightMode ? "#f5f5f4" : "#1c1917",
            color: lightMode ? "#1c1917" : "#fafaf9",
          }} />
        )}
        {q.type === "single" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {q.options.map(opt => {
              const sel = val === opt;
              return (
                <button key={opt} onClick={() => setAnswer(q.id, sel ? "" : opt)} style={{
                  padding: "7px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
                  border: sel ? "2px solid #b45309" : lightMode ? "1px solid #d6d3d1" : "1px solid #44403c",
                  background: sel ? (lightMode ? "#fffbeb" : "#422006") : "transparent",
                  color: sel ? (lightMode ? "#92400e" : "#fbbf24") : (lightMode ? "#44403c" : "#a8a29e"),
                }}>{opt}</button>
              );
            })}
          </div>
        )}
        {q.type === "multi" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {q.options.map(opt => {
              const sel = (val || []).includes(opt);
              return (
                <button key={opt} onClick={() => toggleMulti(q.id, opt)} style={{
                  padding: "7px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
                  border: sel ? "2px solid #b45309" : lightMode ? "1px solid #d6d3d1" : "1px solid #44403c",
                  background: sel ? (lightMode ? "#fffbeb" : "#422006") : "transparent",
                  color: sel ? (lightMode ? "#92400e" : "#fbbf24") : (lightMode ? "#44403c" : "#a8a29e"),
                }}>{sel ? "✓ " : ""}{opt}</button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const questionsUI = (lightMode) => (
    <>
      {sections.map(sec => (
        <div key={sec} style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: lightMode ? "#b45309" : "#b45309", textTransform: "uppercase", letterSpacing: ".4px", marginBottom: 10, paddingBottom: 6, borderBottom: lightMode ? "1px solid #e7e5e4" : "1px solid #292524" }}>{sec}</div>
          {questions.filter(q => q.section === sec).map(q => renderQuestion(q, lightMode))}
        </div>
      ))}
    </>
  );

  if (isClientView) return <Wrapper>{questionsUI(true)}</Wrapper>;

  // Designer dark-mode inline view
  return (
    <div className="au">
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#78716c", fontSize: 13, cursor: "pointer" }}>← Карточка клиента</button>
        <span style={{ color: "#44403c" }}>/</span>
        <span style={{ color: "#d6d3d1", fontSize: 13, fontWeight: 600 }}>Бриф</span>
      </div>

      <div className="glow" style={{ background: S.surfaceLight, border: `1px solid ${S.border}`, borderRadius: 18, padding: "24px 28px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>📊 Бриф — {client.projectType === "commercial" ? "коммерция" : "жилой интерьер"}</div>
            <div style={{ fontSize: 13, color: "#78716c" }}>{client.companyName} · Заполнено {answered} из {questions.length}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Btn variant="success" size="sm" icon="👁" onClick={() => {}}>Превью клиента</Btn>
            <Btn size="sm" icon="💾" onClick={handleSave}>{saved ? "✓ Сохранено" : "Сохранить"}</Btn>
          </div>
        </div>
        <div style={{ height: 6, background: S.border, borderRadius: 3, marginTop: 14, overflow: "hidden" }}>
          <div style={{ height: "100%", background: "linear-gradient(90deg,#b45309,#16a34a)", width: `${pct}%`, borderRadius: 3, transition: "width .5s" }} />
        </div>
      </div>

      {questionsUI(false)}

      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        <Btn variant="ghost" onClick={onClose}>← Назад</Btn>
        <Btn icon="💾" onClick={handleSave}>{saved ? "✓ Сохранено" : "Сохранить бриф"}</Btn>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   PROJECT FOLDER (shared space for designer + client)
   ═══════════════════════════════════════════════════════════════════ */
function ProjectFolder({ client, onUpdate, onClose }) {
  const [newFile, setNewFile] = useState({ folder: Object.keys(client.folder||{})[0]||"", name: "" });
  const folder = client.folder || initFolder();
  const totalFiles = Object.values(folder).reduce((s,f)=>s+f.length,0);

  function addFile() {
    if (!newFile.name.trim() || !newFile.folder) return;
    const ext = newFile.name.split(".").pop()?.toLowerCase();
    const type = ["pdf"].includes(ext)?"pdf":["jpg","jpeg","png","webp"].includes(ext)?"image":"other";
    const updated = { ...folder, [newFile.folder]: [...(folder[newFile.folder]||[]), { name:newFile.name, type, addedAt: new Date().toISOString(), id: uid() }] };
    onUpdate({ ...client, folder: updated });
    setNewFile({ ...newFile, name: "" });
  }

  function removeFile(folderKey, fileId) {
    const updated = { ...folder, [folderKey]: folder[folderKey].filter(f=>f.id!==fileId) };
    onUpdate({ ...client, folder: updated });
  }

  const folderIcons = { "01_Договор":"📝","02_Обмеры_и_фото":"📸","03_Планировка":"🏗","04_Визуализация":"🎨","05_Рабочая_документация":"📐","06_Спецификации":"📋","07_Финальный_проект":"📚" };
  const folderLabels = { "01_Договор":"Договор","02_Обмеры_и_фото":"Обмеры и фото","03_Планировка":"Планировка","04_Визуализация":"Визуализация","05_Рабочая_документация":"Рабочая документация","06_Спецификации":"Спецификации","07_Финальный_проект":"Финальный проект" };

  return (
    <div className="au">
      <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:20 }}>
        <button onClick={onClose} style={{ background:"none",border:"none",color:S.textMuted,fontSize:13,cursor:"pointer" }}>← Карточка клиента</button>
        <span style={{ color:"#44403c" }}>/</span>
        <span style={{ color:S.text,fontSize:13,fontWeight:600 }}>Папка проекта</span>
      </div>

      <div className="glow" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:18,padding:"24px 28px",marginBottom:20 }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6,flexWrap:"wrap",gap:10 }}>
          <div>
            <div style={{ fontSize:20,fontWeight:800 }}>📁 {client.companyName}</div>
            <div style={{ fontSize:13,color:S.textMuted }}>Общая папка проекта · {totalFiles} файлов · Доступна дизайнеру и клиенту</div>
          </div>
          <Badge label="Общий доступ" color="#22c55e" bg="#052e16" />
        </div>
      </div>

      {/* Add file */}
      <div style={{ display:"flex",gap:8,marginBottom:20,flexWrap:"wrap" }}>
        <select value={newFile.folder} onChange={e=>setNewFile({...newFile,folder:e.target.value})} style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:12,minWidth:180 }}>
          {Object.keys(folder).map(k=><option key={k} value={k}>{folderLabels[k]||k}</option>)}
        </select>
        <input value={newFile.name} onChange={e=>setNewFile({...newFile,name:e.target.value})} onKeyDown={e=>e.key==="Enter"&&addFile()} placeholder="Имя файла (напр. план_этажа_v2.pdf)" style={{ flex:1,minWidth:200,background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:12 }} />
        <Btn onClick={addFile} icon="📎">Добавить файл</Btn>
      </div>

      {/* Folder tree */}
      <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
        {Object.entries(folder).map(([key, files]) => (
          <div key={key} className="hovcard" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,overflow:"hidden" }}>
            <div style={{ padding:"14px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:files.length>0?`1px solid ${S.border}`:"none" }}>
              <span style={{ fontSize:20 }}>{folderIcons[key]||"📁"}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14,fontWeight:700 }}>{folderLabels[key]||key}</div>
                <div style={{ fontSize:11,color:S.textMuted }}>{files.length} файлов</div>
              </div>
              {files.length > 0 && <Badge label={`${files.length}`} color="#78716c" bg={S.surfaceLight} />}
            </div>
            {files.length > 0 && (
              <div style={{ padding:"8px 12px" }}>
                {files.map(file => (
                  <div key={file.id||file.name} className="hovrow" style={{ display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:8 }}>
                    <span style={{ fontSize:16 }}>{file.type==="pdf"?"📄":file.type==="image"?"🖼":"📎"}</span>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ fontSize:12,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{file.name}</div>
                      <div style={{ fontSize:10,color:S.textDim }}>{fmtTime(file.addedAt)}</div>
                    </div>
                    <button onClick={()=>removeFile(key,file.id)} style={{ background:"none",border:"none",color:S.textDim,fontSize:11,cursor:"pointer",padding:"4px 8px",borderRadius:4 }}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   CLIENT PORTAL (what the client sees when approving a stage)
   ═══════════════════════════════════════════════════════════════════ */
function ClientPortal({ client, stage, onApprove, onRevision, onClose, settings }) {
  const [comment, setComment] = useState("");
  const [mode, setMode] = useState(null);
  const studioSettings = settings || DEFAULT_SETTINGS;

  return (
    <div className="ai" style={{ position:"fixed",inset:0,zIndex:100,background:"rgba(0,0,0,.7)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}>
      <div style={{ width:"100%",maxWidth:640,maxHeight:"90vh",overflow:"auto",background:"#fafaf9",borderRadius:20,color:"#1c1917" }}>
        {/* Studio branded header */}
        <div style={{ padding:"20px 32px",borderBottom:"1px solid #e7e5e4",background:"#1a1a1a",borderRadius:"20px 20px 0 0",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
          <div style={{ display:"flex",alignItems:"center",gap:14 }}>
            {studioSettings.logoUrl ? (
              <img src={studioSettings.logoUrl} style={{ height:36,width:"auto",objectFit:"contain" }} alt="logo"/>
            ) : (
              <div style={{ width:36,height:36,borderRadius:8,background:`linear-gradient(135deg,${S.primary},${S.primaryDark})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:800,color:"#fff",letterSpacing:1 }}>DE</div>
            )}
            <div>
              <div style={{ fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:700,color:S.primaryLight,letterSpacing:"2px",textTransform:"uppercase" }}>{studioSettings.studioName||STUDIO.name}</div>
              <div style={{ fontSize:9,color:"#888",letterSpacing:"1px",textTransform:"uppercase" }}>{studioSettings.studioSubtitle||STUDIO.subtitle}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background:"#333",border:"none",borderRadius:8,width:32,height:32,fontSize:14,cursor:"pointer",color:"#999",display:"flex",alignItems:"center",justifyContent:"center" }}>✕</button>
        </div>
        {/* Stage info */}
        <div style={{ padding:"22px 32px 16px",borderBottom:"1px solid #e7e5e4",background:"linear-gradient(135deg,#fffbeb,#fef3c7)" }}>
          <div style={{ fontSize:11,fontWeight:600,color:"#92400e",textTransform:"uppercase",letterSpacing:".5px",marginBottom:6 }}>Согласование этапа</div>
          <div style={{ fontSize:22,fontWeight:800,color:"#1c1917",marginBottom:4 }}>{stage.icon} {stage.name}</div>
          <div style={{ fontSize:13,color:S.textMuted }}>Договор №{client.contractNumber} · {client.address}</div>
        </div>
        <div style={{ padding:"24px 32px" }}>
          {/* Status banner */}
          <div style={{ padding:"14px 18px",borderRadius:12,marginBottom:18,background:stage.status==="approved"?"#f0fdf4":stage.status==="revision"?"#fff7ed":"#f5f3ff",border:`1px solid ${stage.status==="approved"?"#bbf7d0":stage.status==="revision"?"#fed7aa":"#ddd6fe"}` }}>
            <div style={{ fontSize:14,fontWeight:700,color:stage.status==="approved"?"#166534":stage.status==="revision"?"#9a3412":"#5b21b6" }}>
              {stage.status==="approved"?"✓ Этап утверждён":stage.status==="revision"?"↺ Запрошены правки":"⏳ Ожидает вашего решения"}
            </div>
          </div>

          {/* Files */}
          <div style={{ marginBottom:18 }}>
            <div style={{ fontSize:12,fontWeight:700,color:S.textDim,textTransform:"uppercase",letterSpacing:".4px",marginBottom:10 }}>Материалы</div>
            {stage.files.length===0?<div style={{ padding:"24px",background:"#f5f5f4",borderRadius:12,textAlign:"center",color:S.textMuted,fontSize:13 }}>Файлы не загружены</div>:
            <div style={{ display:"flex",flexDirection:"column",gap:6 }}>
              {stage.files.map((f,i)=>(
                <div key={i} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px 14px",background:"#f5f5f4",borderRadius:10,border:"1px solid #e7e5e4" }}>
                  <span style={{ fontSize:20 }}>{f.type==="pdf"?"📄":f.type==="image"?"🖼":"📎"}</span>
                  <div style={{ flex:1 }}><div style={{ fontSize:13,fontWeight:600 }}>{f.name}</div><div style={{ fontSize:11,color:S.textMuted }}>{fmtTime(f.addedAt)}</div></div>
                </div>
              ))}
            </div>}
          </div>

          {/* Comments */}
          {stage.comments.length>0&&(
            <div style={{ marginBottom:18 }}>
              <div style={{ fontSize:12,fontWeight:700,color:S.textDim,textTransform:"uppercase",letterSpacing:".4px",marginBottom:10 }}>Обсуждение</div>
              <div style={{ display:"flex",flexDirection:"column",gap:6 }}>
                {stage.comments.map((c,i)=>(
                  <div key={i} style={{ padding:"10px 14px",borderRadius:10,background:c.from==="designer"?"#fffbeb":"#f0f9ff",border:`1px solid ${c.from==="designer"?"#fde68a":"#bae6fd"}` }}>
                    <div style={{ display:"flex",justifyContent:"space-between",marginBottom:3 }}>
                      <span style={{ fontSize:10,fontWeight:700,color:c.from==="designer"?"#92400e":"#0369a1" }}>{c.from==="designer"?"🎨 Дизайнер":"👤 Заказчик"}</span>
                      <span style={{ fontSize:10,color:S.textMuted }}>{fmtTime(c.at)}</span>
                    </div>
                    <div style={{ fontSize:13,color:"#44403c",lineHeight:1.5 }}>{c.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {stage.status==="review"&&!mode&&(
            <div style={{ display:"flex",gap:10 }}>
              <button onClick={()=>setMode("approve")} style={{ flex:1,padding:"14px",borderRadius:12,border:"2px solid #16a34a",background:"#f0fdf4",color:"#166534",fontSize:15,fontWeight:700,cursor:"pointer" }}>✓ Утверждаю</button>
              <button onClick={()=>setMode("revise")} style={{ flex:1,padding:"14px",borderRadius:12,border:"2px solid #ea580c",background:"#fff7ed",color:"#9a3412",fontSize:15,fontWeight:700,cursor:"pointer" }}>↺ Нужны правки</button>
            </div>
          )}

          {mode&&(
            <div className="au">
              <div style={{ padding:20,borderRadius:14,background:mode==="approve"?"#f0fdf4":"#fff7ed",border:`1px solid ${mode==="approve"?"#bbf7d0":"#fed7aa"}` }}>
                <div style={{ fontSize:14,fontWeight:700,color:mode==="approve"?"#166534":"#9a3412",marginBottom:10 }}>
                  {mode==="approve"?"✓ Подтверждение":"↺ Опишите правки"}
                </div>
                <textarea value={comment} onChange={e=>setComment(e.target.value)} placeholder={mode==="approve"?"Комментарий (необязательно)...":"Подробно опишите что изменить..."} style={{ width:"100%",minHeight:80,padding:12,borderRadius:10,border:"1px solid #d6d3d1",fontSize:13,resize:"vertical",fontFamily:"inherit" }}/>
                <div style={{ display:"flex",gap:8,marginTop:12 }}>
                  <button onClick={()=>{mode==="approve"?onApprove(comment):onRevision(comment);setComment("");setMode(null)}} style={{ padding:"10px 20px",borderRadius:10,border:"none",background:mode==="approve"?"#16a34a":"#ea580c",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer" }}>{mode==="approve"?"Подтвердить":"Отправить правки"}</button>
                  <button onClick={()=>{setMode(null);setComment("")}} style={{ padding:"10px 16px",borderRadius:10,border:"1px solid #d6d3d1",background:"#fff",color:S.textMuted,fontSize:13,cursor:"pointer" }}>Отмена</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   STAGE PANEL (designer side — manage stages by phases)
   ═══════════════════════════════════════════════════════════════════ */
function StagePanel({ client, team, settings, flash, onUpdate, onBack }) {
  const [sel, setSel] = useState(null);
  const [portal, setPortal] = useState(false);
  const [dComment, setDComment] = useState("");
  const [newFileName, setNewFileName] = useState("");

  const stages = client.stages || initStages();
  const approved = stages.filter(s=>s.status==="approved").length;
  const pct = Math.round((approved/stages.length)*100);
  const totalCost = stages.reduce((s,st)=>s+(st.cost||0),0);
  const projectRevenue = Number(client.totalPrice)||0;
  const projectProfit = projectRevenue - totalCost;

  function updateStage(sid, upd) {
    const ns = stages.map(s=>s.id===sid?{...s,...upd,updatedAt:new Date().toISOString()}:s);
    const tl = [...(client.timeline||[]),{ id:uid(), at:new Date().toISOString(), action:upd._action||"update", stageId:sid, stageName:stages.find(s=>s.id===sid)?.name, detail:upd._detail||"" }];
    delete upd._action; delete upd._detail;
    const nc = { ...client, stages:ns, timeline:tl };
    // Auto-add approved files to folder
    if (upd.status === "approved") {
      const stage = ns.find(s=>s.id===sid);
      if (stage && stage.files.length > 0) {
        const folderKey = stage.phase === "phase_start" ? (sid==="contract"?"01_Договор":"02_Обмеры_и_фото")
          : stage.phase === "phase_plan" ? "03_Планировка"
          : stage.phase === "phase_viz" ? "04_Визуализация"
          : stage.phase === "phase_docs" ? (sid.startsWith("specs")?"06_Спецификации":"05_Рабочая_документация")
          : "07_Финальный_проект";
        const existingNames = new Set((nc.folder[folderKey]||[]).map(f=>f.name));
        const newFiles = stage.files.filter(f=>!existingNames.has(f.name));
        if (newFiles.length > 0) nc.folder = { ...nc.folder, [folderKey]: [...(nc.folder[folderKey]||[]), ...newFiles] };
      }
    }
    onUpdate(nc);
    if (sel) setSel(ns.find(s=>s.id===sel.id));
  }

  function addFile(sid) {
    if (!newFileName.trim()) return;
    const st = stages.find(s=>s.id===sid);
    const ext = newFileName.split(".").pop()?.toLowerCase();
    const type = ["pdf"].includes(ext)?"pdf":["jpg","jpeg","png","webp"].includes(ext)?"image":"other";
    updateStage(sid, { files:[...(st.files||[]),{ name:newFileName, type, addedAt:new Date().toISOString(), id:uid() }], _action:"file_added", _detail:`Файл: ${newFileName}` });
    setNewFileName("");
  }

  function addComment(sid) {
    if (!dComment.trim()) return;
    const st = stages.find(s=>s.id===sid);
    updateStage(sid, { comments:[...(st.comments||[]),{ from:"designer", text:dComment, at:new Date().toISOString() }], _action:"comment", _detail:dComment });
    setDComment("");
  }

  const selected = sel ? stages.find(s=>s.id===sel.id) : null;

  return (
    <div className="au">
      <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:20 }}>
        <button onClick={onBack} style={{ background:"none",border:"none",color:S.textMuted,fontSize:13,cursor:"pointer" }}>← Карточка клиента</button>
        <span style={{ color:"#44403c" }}>/</span>
        <span style={{ color:S.text,fontSize:13,fontWeight:600 }}>Этапы проекта</span>
      </div>

      {/* Progress header */}
      <div className="glow" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:18,padding:"24px 28px",marginBottom:20 }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:12 }}>
          <div>
            <div style={{ fontSize:20,fontWeight:800 }}>{client.companyName}</div>
            <div style={{ fontSize:13,color:S.textMuted }}>№{client.contractNumber} · {client.address}</div>
          </div>
          <div style={{ display:"flex",gap:20,alignItems:"center" }}>
            {totalCost>0&&(
              <div style={{ display:"flex",gap:16 }}>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:9,color:S.textDim }}>Доход</div>
                  <div style={{ fontSize:14,fontWeight:700,color:"#4ade80",fontFamily:"'JetBrains Mono'" }}>{(projectRevenue/1000).toFixed(0)}К</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:9,color:S.textDim }}>Затраты</div>
                  <div style={{ fontSize:14,fontWeight:700,color:"#fb923c",fontFamily:"'JetBrains Mono'" }}>{(totalCost/1000).toFixed(0)}К</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:9,color:S.textDim }}>Прибыль</div>
                  <div style={{ fontSize:14,fontWeight:700,color:S.primaryLight,fontFamily:"'JetBrains Mono'" }}>{(projectProfit/1000).toFixed(0)}К</div>
                </div>
              </div>
            )}
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:34,fontWeight:900,color:S.primary,fontFamily:"'JetBrains Mono'" }}>{pct}%</div>
              <div style={{ fontSize:11,color:S.textMuted }}>{approved} из {stages.length}</div>
            </div>
          </div>
        </div>
        <div style={{ height:6,background:S.border,borderRadius:3,overflow:"hidden" }}>
          <div style={{ height:"100%",borderRadius:3,background:`linear-gradient(90deg,${S.primary},#16a34a)`,width:`${pct}%`,transition:"width .5s ease" }}/>
        </div>
      </div>

      <div style={{ display:"grid",gridTemplateColumns:selected?"360px 1fr":"1fr",gap:16 }}>
        {/* Stage list grouped by phases */}
        <div style={{ display:"flex",flexDirection:"column",gap:4,maxHeight:selected?"calc(100vh - 250px)":"none",overflow:selected?"auto":"visible" }}>
          {PROJECT_PHASES.map(phase => {
            const phaseStages = stages.filter(s=>s.phase===phase.id);
            const phaseApproved = phaseStages.filter(s=>s.status==="approved").length;
            return (
              <div key={phase.id} style={{ marginBottom:8 }}>
                <div style={{ fontSize:11,fontWeight:700,color:phase.color,textTransform:"uppercase",letterSpacing:".5px",padding:"8px 12px",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                  <span>{phase.name}</span>
                  <span style={{ fontSize:10,color:S.textDim }}>{phaseApproved}/{phaseStages.length}</span>
                </div>
                {phaseStages.map(stage => {
                  const st = STAGE_STATUSES[stage.status];
                  const isSel = selected?.id===stage.id;
                  return (
                    <div key={stage.id} className="hovcard" onClick={()=>setSel(stage)} style={{
                      padding:"12px 14px",borderRadius:10,cursor:"pointer",marginBottom:2,
                      background:isSel?S.surfaceLight:S.surface,
                      border:`1px solid ${isSel?"#44403c":"transparent"}`,
                      display:"flex",alignItems:"center",gap:10,
                    }}>
                      <span style={{ fontSize:18,width:26,textAlign:"center" }}>{stage.icon}</span>
                      <div style={{ flex:1,minWidth:0 }}>
                        <div style={{ fontSize:12,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{stage.name}</div>
                        <div style={{ display:"flex",alignItems:"center",gap:6,marginTop:2 }}>
                          <Badge label={st.label} color={st.color} bg={st.bg} />
                          {stage.files.length>0&&<span style={{ fontSize:10,color:S.textMuted }}>📎{stage.files.length}</span>}
                          {stage.cost>0&&<span style={{ fontSize:10,color:S.primaryLight }}>💰</span>}
                        </div>
                      </div>
                      {stage.assigneeId && <TeamAvatar member={team.find(t=>t.id===stage.assigneeId)} size={22}/>}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="asl" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:24,overflow:"auto",maxHeight:"calc(100vh - 250px)" }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"start",marginBottom:20,flexWrap:"wrap",gap:10 }}>
              <div>
                <div style={{ fontSize:18,fontWeight:800,marginBottom:6 }}>{selected.icon} {selected.name}</div>
                <Badge label={STAGE_STATUSES[selected.status].label} color={STAGE_STATUSES[selected.status].color} bg={STAGE_STATUSES[selected.status].bg} />
              </div>
              {selected.status==="review"&&<Btn variant="success" size="sm" icon="👁" onClick={()=>setPortal(true)}>Превью клиента</Btn>}
            </div>

            {/* Status controls */}
            <div style={{ marginBottom:18 }}>
              <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:8 }}>Статус</div>
              <div style={{ display:"flex",gap:5,flexWrap:"wrap" }}>
                {Object.entries(STAGE_STATUSES).map(([k,v])=>(
                  <button key={k} onClick={()=>updateStage(selected.id,{status:k,sentToClient:k==="review",_action:`status_${k}`,_detail:`→ ${v.label}`})} style={{ padding:"5px 12px",borderRadius:7,fontSize:11,fontWeight:600,background:selected.status===k?v.bg:"transparent",color:selected.status===k?v.color:S.textDim,border:`1px solid ${selected.status===k?v.color+"40":S.border}`,cursor:"pointer" }}>{v.label}</button>
                ))}
              </div>
            </div>

            {/* Assignee + Cost */}
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:18 }}>
              <div>
                <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:6 }}>Исполнитель</div>
                <select value={selected.assigneeId||""} onChange={e=>{updateStage(selected.id,{assigneeId:e.target.value||null,_action:"assignee_changed",_detail:`Назначен: ${team.find(t=>t.id===e.target.value)?.name||"—"}`})}} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:7,padding:"8px 10px",color:S.text,fontSize:12 }}>
                  <option value="">— Не назначен —</option>
                  {team.map(m=>{const r=ROLES[m.role]||{};return <option key={m.id} value={m.id}>{r.icon} {m.name} ({r.label}){m.type==="outsource"?" · аутсорс":""}</option>})}
                </select>
                {selected.assigneeId && (() => {
                  const m = team.find(t=>t.id===selected.assigneeId);
                  if (!m) return null;
                  const r = ROLES[m.role]||{};
                  return (
                    <div style={{ display:"flex",alignItems:"center",gap:8,marginTop:6,padding:"6px 10px",background:`${r.color}10`,borderRadius:6,border:`1px solid ${r.color}20` }}>
                      <TeamAvatar member={m} size={24}/>
                      <div>
                        <div style={{ fontSize:11,fontWeight:600,color:r.color }}>{m.name}</div>
                        <div style={{ fontSize:10,color:S.textDim }}>{r.label} · {m.type==="outsource"?"аутсорс":"штат"}{m.rate>0?` · ${m.rate.toLocaleString("ru-RU")} ₽${m.rateUnit?` ${m.rateUnit}`:"/мес"}`:""}</div>
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div>
                <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:6 }}>Затраты и время</div>
                <div style={{ display:"flex",gap:4,marginBottom:6 }}>
                  <input type="number" value={selected.cost||""} onChange={e=>{updateStage(selected.id,{cost:Number(e.target.value)||0,_action:"cost_updated",_detail:`Затраты: ${e.target.value}`})}} placeholder="0" style={{ flex:1,background:S.surface,border:`1px solid ${S.border}`,borderRadius:7,padding:"8px 10px",color:S.text,fontSize:12 }}/>
                  <select value={selected.costCurrency||"RUB"} onChange={e=>updateStage(selected.id,{costCurrency:e.target.value})} style={{ background:S.surface,border:`1px solid ${S.border}`,borderRadius:7,padding:"8px 6px",color:S.text,fontSize:11,width:60 }}>
                    {Object.entries(CURRENCIES).map(([k,v])=><option key={k} value={k}>{v.symbol}</option>)}
                  </select>
                </div>
                <div style={{ display:"flex",gap:4,alignItems:"center" }}>
                  <span style={{ fontSize:10,color:S.textDim }}>⏱</span>
                  <input type="number" value={selected.hoursSpent||""} onChange={e=>{updateStage(selected.id,{hoursSpent:Number(e.target.value)||0,_action:"hours_logged",_detail:`${e.target.value} ч`})}} placeholder="0" style={{ width:60,background:S.surface,border:`1px solid ${S.border}`,borderRadius:7,padding:"6px 8px",color:S.text,fontSize:11 }}/>
                  <span style={{ fontSize:10,color:S.textDim }}>часов</span>
                  {selected.cost>0&&selected.hoursSpent>0&&(
                    <span style={{ fontSize:10,color:S.primaryLight,marginLeft:8 }}>{Math.round(selected.cost/selected.hoursSpent).toLocaleString()} {(CURRENCIES[selected.costCurrency]||CURRENCIES.RUB).symbol}/ч</span>
                  )}
                </div>
              </div>
            </div>

            {/* Files */}
            <div style={{ marginBottom:18 }}>
              <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:8 }}>Файлы</div>
              {selected.files.map((file,i)=>(
                <div key={i} style={{ display:"flex",alignItems:"center",gap:8,padding:"8px 10px",background:S.surfaceLight,borderRadius:8,border:`1px solid ${S.border}`,marginBottom:4 }}>
                  <span style={{ fontSize:16 }}>{file.type==="pdf"?"📄":file.type==="image"?"🖼":"📎"}</span>
                  <div style={{ flex:1 }}><div style={{ fontSize:12,fontWeight:500 }}>{file.name}</div><div style={{ fontSize:10,color:S.textDim }}>{fmtTime(file.addedAt)}</div></div>
                </div>
              ))}
              <div style={{ display:"flex",gap:6,marginTop:6 }}>
                <input value={newFileName} onChange={e=>setNewFileName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addFile(selected.id)} placeholder="имя_файла.pdf" style={{ flex:1,background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:7,padding:"7px 10px",color:S.text,fontSize:11 }}/>
                <Btn size="sm" variant="secondary" onClick={()=>addFile(selected.id)} icon="📎">Добавить</Btn>
              </div>
            </div>

            {/* Comments */}
            <div style={{ marginBottom:18 }}>
              <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:8 }}>Обсуждение</div>
              {selected.comments.length>0&&(
                <div style={{ display:"flex",flexDirection:"column",gap:6,marginBottom:8,maxHeight:220,overflow:"auto" }}>
                  {selected.comments.map((c,i)=>(
                    <div key={i} style={{ padding:"8px 12px",borderRadius:8,background:c.from==="designer"?"#422006":"#0c4a6e",border:`1px solid ${c.from==="designer"?"#92400e30":"#0369a130"}` }}>
                      <div style={{ display:"flex",justifyContent:"space-between",marginBottom:2 }}>
                        <span style={{ fontSize:10,fontWeight:700,color:c.from==="designer"?"#fbbf24":"#7dd3fc" }}>{c.from==="designer"?"Вы":"Заказчик"}</span>
                        <span style={{ fontSize:9,color:S.textDim }}>{fmtTime(c.at)}</span>
                      </div>
                      <div style={{ fontSize:12,color:S.text,lineHeight:1.4 }}>{c.text}</div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display:"flex",gap:6 }}>
                <input value={dComment} onChange={e=>setDComment(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addComment(selected.id)} placeholder="Комментарий..." style={{ flex:1,background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:7,padding:"7px 10px",color:S.text,fontSize:11 }}/>
                <Btn size="sm" onClick={()=>addComment(selected.id)} icon="💬">Отправить</Btn>
              </div>
            </div>

            {/* Prompts */}
            {selected.status==="in_progress"&&selected.files.length>0&&(
              <div style={{ padding:"16px 18px",borderRadius:12,background:"linear-gradient(135deg,#1e1b4b,#312e81)",border:"1px solid #4338ca30" }}>
                <div style={{ fontSize:12,fontWeight:700,color:"#c4b5fd",marginBottom:8 }}>Файлы готовы — отправить клиенту?</div>
                <div style={{ display:"flex",gap:8,flexWrap:"wrap" }}>
                  <Btn size="sm" onClick={()=>{
                    const token = uid()+uid();
                    const origin = typeof window !== 'undefined' ? window.location.origin : '';
                    const link = `${origin}/approve/${token}`;
                    updateStage(selected.id,{status:"review",sentToClient:true,approvalToken:token,approvalLink:link,sentAt:new Date().toISOString(),_action:"sent_for_review",_detail:`Ссылка: ${link}`});
                  }} style={{ background:"#6366f1",border:"none" }} icon="📧">Отправить на согласование</Btn>
                  <Btn size="sm" variant="secondary" icon="👁" onClick={()=>setPortal(true)}>Превью</Btn>
                </div>
              </div>
            )}
            {selected.status==="review"&&(
              <div style={{ padding:"14px 18px",borderRadius:12,background:`${S.primary}10`,border:`1px solid ${S.primary}25` }}>
                <div style={{ fontSize:11,fontWeight:700,color:S.primaryLight,marginBottom:6 }}>🔗 Ссылка для клиента</div>
                <div style={{ display:"flex",gap:6,alignItems:"center" }}>
                  <code style={{ flex:1,fontSize:11,color:"#a78bfa",background:S.surface,padding:"8px 10px",borderRadius:6,border:`1px solid ${S.border}`,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontFamily:"'JetBrains Mono'" }}>
                    {selected.approvalLink||`studio.dinaezer.ru/approve/${selected.approvalToken||"..."}`}
                  </code>
                  <Btn size="sm" variant="secondary" onClick={()=>{navigator.clipboard?.writeText(selected.approvalLink||"");flash("Ссылка скопирована","info")}}>📋</Btn>
                  <Btn size="sm" variant="success" icon="👁" onClick={()=>setPortal(true)}>Превью</Btn>
                </div>
                {selected.sentAt&&<div style={{ fontSize:10,color:S.textDim,marginTop:6 }}>Отправлено: {fmtTime(selected.sentAt)}</div>}
              </div>
            )}
            {selected.status==="revision"&&selected.clientResponse?.comment&&(
              <div style={{ padding:"14px 18px",borderRadius:12,background:"#431407",border:"1px solid #9a341230" }}>
                <div style={{ fontSize:12,fontWeight:700,color:"#fdba74",marginBottom:6 }}>⚠️ Правки от клиента</div>
                <div style={{ fontSize:12,color:"#fed7aa",lineHeight:1.4,marginBottom:10 }}>«{selected.clientResponse.comment}»</div>
                <Btn size="sm" variant="secondary" onClick={()=>updateStage(selected.id,{status:"in_progress",_action:"took_to_work",_detail:"Взято в работу после правок"})} icon="🔄">Взять в работу</Btn>
              </div>
            )}
          </div>
        )}
      </div>

      {portal&&selected&&(
        <ClientPortal client={client} stage={selected} settings={settings}
          onApprove={c=>{updateStage(selected.id,{status:"approved",clientResponse:{action:"approved",comment:c,at:new Date().toISOString()},comments:[...(selected.comments||[]),...(c?[{from:"client",text:c,at:new Date().toISOString()}]:[])],_action:"client_approved",_detail:c||"Утверждено"});setPortal(false)}}
          onRevision={c=>{updateStage(selected.id,{status:"revision",clientResponse:{action:"revision",comment:c,at:new Date().toISOString()},comments:[...(selected.comments||[]),{from:"client",text:c,at:new Date().toISOString()}],_action:"client_revision",_detail:c});setPortal(false)}}
          onClose={()=>setPortal(false)}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   TEAM PANEL — full CRUD for team members + studio settings
   ═══════════════════════════════════════════════════════════════════ */
function TeamPanel({ team, clients, settings, onUpdateTeam, onUpdateSettings, onClose, flash }) {
  const [editing, setEditing] = useState(null); // null or member object

  function saveMember(m) {
    const updated = m.id ? team.map(t=>t.id===m.id?m:t) : [...team, {...m, id:uid(), avatar: m.name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()}];
    onUpdateTeam(updated);
    setEditing(null);
    flash(m.id ? "Сотрудник обновлён" : "Сотрудник добавлен", "success");
  }

  function deleteMember(id) {
    if (!confirm("Удалить сотрудника? Назначения на этапы сохранятся.")) return;
    onUpdateTeam(team.filter(t=>t.id!==id));
    flash("Сотрудник удалён", "error");
  }

  const emptyMember = { name:"", role:"designer", rate:0, type:"outsource", phone:"", email:"", tax:"self", rateUnit:"" };

  // Edit form
  if (editing) {
    const f = editing;
    const set = (k,v)=>setEditing({...f,[k]:v});
    return (
      <div className="au" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:18,padding:28 }}>
        <h3 style={{ fontSize:18,fontWeight:800,marginBottom:24 }}>{f.id?"✏️ Редактировать сотрудника":"➕ Новый сотрудник"}</h3>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"14px 18px" }}>
          <Input label="ФИО" value={f.name} onChange={v=>set("name",v)} span={2}/>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block",textTransform:"uppercase" }}>Роль</label>
            <select value={f.role} onChange={e=>set("role",e.target.value)} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              {Object.entries(ROLES).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block",textTransform:"uppercase" }}>Тип</label>
            <select value={f.type} onChange={e=>set("type",e.target.value)} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              <option value="staff">Штат</option>
              <option value="outsource">Аутсорс</option>
            </select>
          </div>
          <Input label="Ставка (₽)" type="number" value={f.rate} onChange={v=>set("rate",Number(v))}/>
          <Input label="Единица (за ракурс / за лист / в мес.)" value={f.rateUnit||""} onChange={v=>set("rateUnit",v)} placeholder="за ракурс"/>
          <Input label="Телефон" value={f.phone} onChange={v=>set("phone",v)}/>
          <Input label="Email" value={f.email||""} onChange={v=>set("email",v)}/>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block",textTransform:"uppercase" }}>Налоговая система</label>
            <select value={f.tax||"self"} onChange={e=>set("tax",e.target.value)} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              {Object.entries(TAX_SYSTEMS).map(([k,v])=><option key={k} value={k}>{v.label} — {v.desc}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display:"flex",gap:8,marginTop:20,justifyContent:"flex-end" }}>
          <Btn variant="ghost" onClick={()=>setEditing(null)}>Отмена</Btn>
          <Btn onClick={()=>saveMember(f)} icon="💾">Сохранить</Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="au">
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24,flexWrap:"wrap",gap:12 }}>
        <h2 style={{ fontSize:22,fontWeight:800 }}>👥 Команда студии</h2>
        <div style={{ display:"flex",gap:8 }}>
          <Btn onClick={()=>setEditing({...emptyMember})} icon="➕">Добавить сотрудника</Btn>
          <Btn variant="ghost" onClick={onClose}>← К проектам</Btn>
        </div>
      </div>

      {/* Studio settings */}
      <div className="glow" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:"22px 26px",marginBottom:20 }}>
        <div style={{ fontSize:12,fontWeight:700,color:S.primaryLight,textTransform:"uppercase",letterSpacing:".5px",marginBottom:14 }}>Настройки студии</div>
        <div style={{ display:"grid",gridTemplateColumns:"auto 1fr 1fr",gap:18,alignItems:"center" }}>
          <div style={{ width:72,height:72,borderRadius:14,border:`2px dashed ${S.border}`,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",background:S.surface,cursor:"pointer" }}
            onClick={()=>{const url=prompt("URL логотипа (PNG/SVG):","https://");if(url&&url!=="https://"){onUpdateSettings({...settings,logoUrl:url});flash("Логотип обновлён","info")}}}>
            {settings.logoUrl?<img src={settings.logoUrl} style={{ width:"100%",height:"100%",objectFit:"contain" }} alt=""/>:<span style={{ fontSize:10,color:S.textDim,textAlign:"center" }}>+ Лого</span>}
          </div>
          <div>
            <label style={{ fontSize:10,fontWeight:600,color:S.textDim,display:"block",marginBottom:4 }}>НАЗВАНИЕ</label>
            <input value={settings.studioName||""} onChange={e=>onUpdateSettings({...settings,studioName:e.target.value})} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:7,padding:"8px 10px",color:S.text,fontSize:13,fontFamily:"'Cormorant Garamond',serif",fontWeight:700,letterSpacing:"2px" }}/>
          </div>
          <div>
            <label style={{ fontSize:10,fontWeight:600,color:S.textDim,display:"block",marginBottom:4 }}>ПОДЗАГОЛОВОК</label>
            <input value={settings.studioSubtitle||""} onChange={e=>onUpdateSettings({...settings,studioSubtitle:e.target.value})} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:7,padding:"8px 10px",color:S.text,fontSize:12 }}/>
          </div>
        </div>
      </div>

      {/* Tax summary */}
      <div style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,padding:"14px 22px",marginBottom:20,display:"flex",gap:16,flexWrap:"wrap",fontSize:11 }}>
        <span style={{ fontWeight:700,color:S.textDim }}>Налоги:</span>
        {Object.entries(TAX_SYSTEMS).filter(([k])=>team.some(m=>m.tax===k)).map(([k,v])=>(
          <span key={k} style={{ color:S.textMuted }}><strong style={{ color:"#fbbf24" }}>{v.label}</strong>: {team.filter(m=>m.tax===k).map(m=>m.name.split(" ")[0]).join(", ")}</span>
        ))}
      </div>

      {/* Team cards */}
      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:14 }}>
        {team.map((m,i)=>{
          const r = ROLES[m.role]||{};
          const projectCount = clients.filter(c=>(c.stages||[]).some(s=>s.assigneeId===m.id&&s.status!=="pending")).length;
          const activeStages = clients.reduce((s,c)=>(c.stages||[]).filter(st=>st.assigneeId===m.id&&["in_progress","review"].includes(st.status)).length+s,0);
          const totalCost = clients.reduce((s,c)=>(c.stages||[]).filter(st=>st.assigneeId===m.id).reduce((ss,st)=>ss+(st.cost||0),0)+s,0);
          return (
            <div key={m.id} className="au hovcard" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:"20px 22px",animationDelay:`${i*50}ms` }}>
              <div style={{ display:"flex",alignItems:"center",gap:14,marginBottom:14 }}>
                <TeamAvatar member={m} size={44}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:15,fontWeight:700 }}>{m.name}</div>
                  <div style={{ display:"flex",alignItems:"center",gap:6,marginTop:2 }}>
                    <Badge label={r.label} color={r.color} bg={`${r.color}15`}/>
                    <span style={{ fontSize:10,color:m.type==="outsource"?"#fb923c":S.textDim,fontWeight:600 }}>{m.type==="outsource"?"АУТСОРС":"ШТАТ"}</span>
                  </div>
                </div>
                <div style={{ display:"flex",gap:4 }}>
                  <Btn variant="ghost" size="sm" onClick={()=>setEditing({...m})}>✏️</Btn>
                  <Btn variant="ghost" size="sm" onClick={()=>deleteMember(m.id)} style={{ color:"#ef4444" }}>✕</Btn>
                </div>
              </div>
              <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8 }}>
                {[{v:projectCount,l:"проектов",c:r.color},{v:activeStages,l:"в работе",c:"#f59e0b"},{v:totalCost>0?`${(totalCost/1000).toFixed(0)}К`:"—",l:"затраты",c:S.primaryLight}].map((x,j)=>(
                  <div key={j} style={{ textAlign:"center",padding:8,background:S.surface,borderRadius:8 }}>
                    <div style={{ fontSize:16,fontWeight:800,color:x.c,fontFamily:"'JetBrains Mono'" }}>{x.v}</div>
                    <div style={{ fontSize:9,color:S.textDim }}>{x.l}</div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize:11,color:S.textMuted,marginTop:10 }}>
                {m.rate>0&&<span>Ставка: {m.rate.toLocaleString("ru-RU")} ₽{m.rateUnit?` ${m.rateUnit}`:"/мес"} · </span>}
                <span style={{ color:"#fbbf24" }}>{TAX_SYSTEMS[m.tax]?.label||"—"}</span>
              </div>
              <div style={{ fontSize:10,color:S.textDim,marginTop:3 }}>{m.phone}{m.email?` · ${m.email}`:""}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SUPPLIERS DIRECTORY
   ═══════════════════════════════════════════════════════════════════ */
function SuppliersPanel({ suppliers, onUpdate, onClose, onShare }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [editing, setEditing] = useState(null);

  const filtered = suppliers.filter(s => {
    const q = search.toLowerCase();
    const ms = !q || [s.name,s.contact,s.category,s.city,s.notes].some(f=>(f||"").toLowerCase().includes(q));
    const mc = catFilter === "all" || s.category === catFilter;
    return ms && mc;
  });

  function saveSupplier(sup) {
    const updated = sup.id ? suppliers.map(s=>s.id===sup.id?sup:s) : [...suppliers, {...sup, id:uid()}];
    onUpdate(updated);
    setEditing(null);
  }

  if (editing) {
    const f = editing;
    const set = (k,v) => setEditing({...f,[k]:v});
    return (
      <div className="au" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:24 }}>
        <h3 style={{ fontSize:16,fontWeight:700,marginBottom:20 }}>{f.id?"Редактировать":"Новый поставщик"}</h3>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px 16px" }}>
          <Input label="Название" value={f.name} onChange={v=>set("name",v)} span={2}/>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block",textTransform:"uppercase" }}>Категория</label>
            <select value={f.category||"other"} onChange={e=>set("category",e.target.value)} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              {Object.entries(SUPPLIER_CATEGORIES).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
            </select>
          </div>
          <Input label="Контактное лицо" value={f.contact} onChange={v=>set("contact",v)}/>
          <Input label="Телефон" value={f.phone} onChange={v=>set("phone",v)}/>
          <Input label="Email" value={f.email} onChange={v=>set("email",v)}/>
          <Input label="Сайт" value={f.website} onChange={v=>set("website",v)} span={2} placeholder="https://"/>
          <Input label="Город" value={f.city} onChange={v=>set("city",v)}/>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block",textTransform:"uppercase" }}>Рейтинг</label>
            <div style={{ display:"flex",gap:4 }}>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>set("rating",n)} style={{ background:"none",border:"none",fontSize:20,cursor:"pointer",opacity:(f.rating||0)>=n?1:.3 }}>★</button>)}</div>
          </div>
          <Input label="Заметки" value={f.notes} onChange={v=>set("notes",v)} rows={2} span={2}/>
        </div>
        <div style={{ display:"flex",gap:8,marginTop:16,justifyContent:"flex-end" }}>
          <Btn variant="ghost" onClick={()=>setEditing(null)}>Отмена</Btn>
          <Btn onClick={()=>saveSupplier(f)} icon="💾">Сохранить</Btn>
        </div>
      </div>
    );
  }

  return (
    <div className="au">
      <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:20 }}>
        <button onClick={onClose} style={{ background:"none",border:"none",color:S.textMuted,fontSize:13,cursor:"pointer" }}>← Назад</button>
        <span style={{ color:S.border }}>/</span>
        <span style={{ color:S.text,fontSize:13,fontWeight:600 }}>Поставщики и подрядчики</span>
      </div>

      <div style={{ display:"flex",gap:10,marginBottom:16,flexWrap:"wrap" }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Поиск поставщиков..." style={{ flex:1,minWidth:200,background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:10,padding:"10px 14px",color:S.text,fontSize:13 }}/>
        <select value={catFilter} onChange={e=>setCatFilter(e.target.value)} style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:10,padding:"10px 14px",color:S.text,fontSize:13 }}>
          <option value="all">Все категории</option>
          {Object.entries(SUPPLIER_CATEGORIES).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
        </select>
        <Btn onClick={()=>setEditing({name:"",category:"other",contact:"",phone:"",email:"",website:"",city:"",notes:"",rating:0})} icon="➕">Добавить</Btn>
      </div>

      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:12 }}>
        {filtered.map((s,i)=>{
          const cat = SUPPLIER_CATEGORIES[s.category]||{};
          return (
            <div key={s.id} className="au hovcard" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,padding:"18px 20px",animationDelay:`${i*40}ms` }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"start",marginBottom:10 }}>
                <div>
                  <div style={{ fontSize:15,fontWeight:700 }}>{s.name}</div>
                  <Badge label={cat.label||s.category} color={S.primaryLight} bg={`${S.primary}15`}/>
                </div>
                <div style={{ display:"flex",gap:4 }}>
                  {onShare&&<Btn variant="ghost" size="sm" onClick={()=>onShare(s)} title="Поделиться с клиентом">📤</Btn>}
                  <Btn variant="ghost" size="sm" onClick={()=>setEditing({...s})}>✏️</Btn>
                </div>
              </div>
              {s.contact&&<div style={{ fontSize:12,color:S.text,marginBottom:4 }}>👤 {s.contact}</div>}
              <div style={{ fontSize:12,color:S.textMuted,display:"flex",flexDirection:"column",gap:2 }}>
                {s.phone&&<span>📱 {s.phone}</span>}
                {s.email&&<span>✉️ {s.email}</span>}
                {s.website&&<a href={s.website} target="_blank" rel="noopener noreferrer" style={{ color:"#7C9AE0",textDecoration:"none" }}>🌐 {s.website.replace(/https?:\/\//,"")}</a>}
                {s.city&&<span>📍 {s.city}</span>}
              </div>
              {s.notes&&<div style={{ fontSize:11,color:S.textDim,marginTop:6,lineHeight:1.4 }}>{s.notes}</div>}
              {s.rating>0&&<div style={{ marginTop:6,color:"#fbbf24",fontSize:13 }}>{"★".repeat(s.rating)}{"☆".repeat(5-s.rating)}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SPEC TABLE — items with clickable links for client
   ═══════════════════════════════════════════════════════════════════ */
function SpecTable({ client, suppliers, onUpdate, onClose }) {
  const specs = client.specs || [];
  const [editing, setEditing] = useState(null);
  const rooms = [...new Set(specs.map(s=>s.room).filter(Boolean))];

  function saveItem(item) {
    const updated = item.id ? specs.map(s=>s.id===item.id?item:s) : [...specs, {...item, id:uid()}];
    onUpdate({...client, specs: updated});
    setEditing(null);
  }
  function deleteItem(id) { onUpdate({...client, specs: specs.filter(s=>s.id!==id)}); }

  const totalRub = specs.reduce((s,i)=>{
    const cur = CURRENCIES[i.currency]||CURRENCIES.RUB;
    return s + (i.price||0) * (i.qty||1) * cur.rate;
  },0);

  const emptySpec = { category:"furniture",name:"",supplier:"",supplierId:"",url:"",price:0,currency:"RUB",qty:1,unit:"шт",room:"",notes:"" };

  if (editing) {
    const f = editing;
    const set = (k,v)=>setEditing({...f,[k]:v});
    return (
      <div className="au" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:24 }}>
        <h3 style={{ fontSize:16,fontWeight:700,marginBottom:20 }}>{f.id?"Редактировать":"Добавить позицию"}</h3>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px 16px" }}>
          <Input label="Название" value={f.name} onChange={v=>set("name",v)} span={2} placeholder="Напр: Диван угловой Minotti Hamilton"/>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block",textTransform:"uppercase" }}>Категория</label>
            <select value={f.category} onChange={e=>set("category",e.target.value)} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              {Object.entries(SUPPLIER_CATEGORIES).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block",textTransform:"uppercase" }}>Поставщик</label>
            <select value={f.supplierId||""} onChange={e=>{const sp=suppliers.find(s=>s.id===e.target.value);set("supplierId",e.target.value);if(sp)set("supplier",sp.name)}} style={{ width:"100%",background:S.surface,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              <option value="">— Выбрать —</option>
              {suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <Input label="Ссылка на товар" value={f.url} onChange={v=>set("url",v)} span={2} placeholder="https://..."/>
          <Input label="Помещение" value={f.room} onChange={v=>set("room",v)} placeholder="Гостиная"/>
          <div style={{ display:"grid",gridTemplateColumns:"1fr auto 1fr auto",gap:8,gridColumn:"span 1" }}>
            <Input label="Цена" type="number" value={f.price} onChange={v=>set("price",Number(v))}/>
            <div>
              <label style={{ fontSize:11,fontWeight:600,color:S.textDim,marginBottom:5,display:"block" }}>Валюта</label>
              <select value={f.currency||"RUB"} onChange={e=>set("currency",e.target.value)} style={{ background:S.surface,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 8px",color:S.text,fontSize:12 }}>
                {Object.entries(CURRENCIES).map(([k,v])=><option key={k} value={k}>{v.symbol} {k}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8 }}>
            <Input label="Кол-во" type="number" value={f.qty} onChange={v=>set("qty",Number(v))}/>
            <Input label="Ед." value={f.unit||"шт"} onChange={v=>set("unit",v)}/>
          </div>
          <Input label="Примечание" value={f.notes} onChange={v=>set("notes",v)} span={2}/>
        </div>
        <div style={{ display:"flex",gap:8,marginTop:16,justifyContent:"flex-end" }}>
          <Btn variant="ghost" onClick={()=>setEditing(null)}>Отмена</Btn>
          <Btn onClick={()=>saveItem(f)} icon="💾">Сохранить</Btn>
        </div>
      </div>
    );
  }

  // Group by room
  const byRoom = {};
  specs.forEach(s=>{ const r=s.room||"Без помещения"; (byRoom[r]=byRoom[r]||[]).push(s) });

  return (
    <div className="au">
      <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:20 }}>
        <button onClick={onClose} style={{ background:"none",border:"none",color:S.textMuted,fontSize:13,cursor:"pointer" }}>← Карточка клиента</button>
        <span style={{ color:S.border }}>/</span>
        <span style={{ color:S.text,fontSize:13,fontWeight:600 }}>Спецификация проекта</span>
      </div>

      <div className="glow" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:"20px 24px",marginBottom:16,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12 }}>
        <div>
          <div style={{ fontSize:18,fontWeight:800 }}>📋 Спецификация — {client.companyName}</div>
          <div style={{ fontSize:12,color:S.textMuted }}>{specs.length} позиций · Общая сумма ≈ {fmtMoney(totalRub)}</div>
        </div>
        <Btn onClick={()=>setEditing({...emptySpec})} icon="➕">Добавить позицию</Btn>
      </div>

      {specs.length===0?(
        <div style={{ textAlign:"center",padding:"50px",background:S.surfaceLight,borderRadius:16,border:`1px solid ${S.border}`,color:S.textDim }}>
          <div style={{ fontSize:40,marginBottom:10 }}>📦</div>
          <div style={{ fontSize:14,fontWeight:600 }}>Спецификация пуста</div>
          <div style={{ fontSize:12,marginTop:4 }}>Добавьте мебель, материалы, освещение с ссылками для клиента</div>
        </div>
      ):(
        Object.entries(byRoom).map(([room, items])=>(
          <div key={room} style={{ marginBottom:16 }}>
            <div style={{ fontSize:12,fontWeight:700,color:S.primaryLight,textTransform:"uppercase",letterSpacing:".4px",padding:"8px 0",borderBottom:`1px solid ${S.border}`,marginBottom:8 }}>🏠 {room}</div>
            <div style={{ display:"flex",flexDirection:"column",gap:6 }}>
              {items.map(item=>{
                const cat = SUPPLIER_CATEGORIES[item.category]||{};
                const cur = CURRENCIES[item.currency]||CURRENCIES.RUB;
                const total = (item.price||0)*(item.qty||1);
                return (
                  <div key={item.id} className="hovcard" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:10,padding:"12px 16px",display:"flex",alignItems:"center",gap:12 }}>
                    <span style={{ fontSize:18 }}>{cat.icon||"📦"}</span>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div style={{ display:"flex",alignItems:"baseline",gap:8 }}>
                        <span style={{ fontSize:13,fontWeight:600 }}>{item.name}</span>
                        {item.url&&<a href={item.url} target="_blank" rel="noopener noreferrer" style={{ fontSize:10,color:"#7C9AE0",textDecoration:"none" }}>🔗 ссылка</a>}
                      </div>
                      <div style={{ fontSize:11,color:S.textMuted,display:"flex",gap:8,flexWrap:"wrap",marginTop:2 }}>
                        {item.supplier&&<span>🏪 {item.supplier}</span>}
                        <span>{item.qty} {item.unit} × {item.price?.toLocaleString()} {cur.symbol}</span>
                        <span style={{ fontWeight:600,color:S.primaryLight }}>= {total.toLocaleString()} {cur.symbol}</span>
                      </div>
                    </div>
                    <div style={{ display:"flex",gap:4 }}>
                      <Btn variant="ghost" size="sm" onClick={()=>setEditing({...item})}>✏️</Btn>
                      <Btn variant="ghost" size="sm" onClick={()=>deleteItem(item.id)} style={{ color:"#ef4444" }}>✕</Btn>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   NOTIFICATION BELL (simple in-app notifications)
   ═══════════════════════════════════════════════════════════════════ */
function NotificationBell({ clients }) {
  const [open, setOpen] = useState(false);

  // Generate notifications from stage states
  const notifications = [];
  const now = Date.now();
  const DAY3 = 3 * 24 * 60 * 60 * 1000;

  clients.forEach(c => {
    (c.stages || []).forEach(st => {
      // Overdue: sent for review > 3 days ago, still in review
      if (st.status === "review" && st.sentAt) {
        const elapsed = now - new Date(st.sentAt).getTime();
        if (elapsed > DAY3) {
          notifications.push({ id: `overdue-${c.id}-${st.id}`, type: "overdue", icon: "⏰",
            msg: `${c.companyName}: «${st.name}» — просрочено ${Math.floor(elapsed/86400000)} дн. Авто-утверждение по договору.`,
            at: st.sentAt, clientId: c.id, stageId: st.id, severity: "high" });
        }
      }
      // Revision requested
      if (st.status === "revision" && st.clientResponse?.at) {
        const elapsed = now - new Date(st.clientResponse.at).getTime();
        if (elapsed < 7 * 86400000) {
          notifications.push({ id: `revision-${c.id}-${st.id}`, type: "revision", icon: "⚠️",
            msg: `${c.companyName}: правки на «${st.name}» — ${st.clientResponse.comment?.slice(0,60)}...`,
            at: st.clientResponse.at, clientId: c.id, stageId: st.id, severity: "medium" });
        }
      }
      // Recently approved
      if (st.status === "approved" && st.clientResponse?.at) {
        const elapsed = now - new Date(st.clientResponse.at).getTime();
        if (elapsed < 2 * 86400000) {
          notifications.push({ id: `approved-${c.id}-${st.id}`, type: "approved", icon: "✅",
            msg: `${c.companyName}: «${st.name}» утверждён клиентом`,
            at: st.clientResponse.at, clientId: c.id, stageId: st.id, severity: "low" });
        }
      }
    });
  });

  notifications.sort((a,b) => new Date(b.at) - new Date(a.at));
  const urgentCount = notifications.filter(n=>n.severity==="high").length;

  return (
    <div style={{ position:"relative" }}>
      <button onClick={()=>setOpen(!open)} style={{ background:"none",border:"none",fontSize:18,cursor:"pointer",position:"relative",padding:"6px",color:S.textMuted }}>
        🔔
        {notifications.length>0&&<span style={{ position:"absolute",top:0,right:0,width:16,height:16,borderRadius:8,background:urgentCount>0?"#ef4444":"#f59e0b",fontSize:9,fontWeight:800,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center" }}>{notifications.length}</span>}
      </button>
      {open&&(
        <div className="au" style={{ position:"absolute",right:0,top:"100%",marginTop:8,width:380,maxHeight:400,overflow:"auto",background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,boxShadow:"0 12px 40px rgba(0,0,0,.5)",zIndex:200,padding:8 }}>
          <div style={{ padding:"8px 12px",fontSize:11,fontWeight:700,color:S.textDim,textTransform:"uppercase",borderBottom:`1px solid ${S.border}`,marginBottom:4 }}>Уведомления ({notifications.length})</div>
          {notifications.length===0?<div style={{ padding:20,textAlign:"center",color:S.textDim,fontSize:12 }}>Всё спокойно ✨</div>:
          notifications.slice(0,15).map(n=>(
            <div key={n.id} style={{ padding:"10px 12px",borderRadius:8,marginBottom:2,background:n.severity==="high"?`#ef444410`:n.severity==="medium"?"#fb923c08":"transparent",borderLeft:`3px solid ${n.severity==="high"?"#ef4444":n.severity==="medium"?"#fb923c":"#4ade80"}` }}>
              <div style={{ fontSize:12,color:S.text,lineHeight:1.4 }}>{n.icon} {n.msg}</div>
              <div style={{ fontSize:10,color:S.textDim,marginTop:2 }}>{fmtTime(n.at)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   CLIENT FORM
   ═══════════════════════════════════════════════════════════════════ */
function ClientForm({ client, onSave, onCancel }) {
  const [form, setForm] = useState({ ...client, stages:client.stages||initStages(), folder:client.folder||initFolder() });
  const set = (k,v)=>setForm(p=>({...p,[k]:v}));
  const tp = Number(form.totalPrice)||0;

  return (
    <div className="au" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:18,padding:28 }}>
      <h2 style={{ fontSize:20,fontWeight:800,marginBottom:28 }}>{client.id?"✏️ Редактирование":"➕ Новый клиент"}</h2>
      <div style={{ display:"flex",flexDirection:"column",gap:28 }}>
        <Section title="Договор" icon="📝">
          <Input label="Номер" value={form.contractNumber} onChange={v=>set("contractNumber",v)}/>
          <Input label="Дата" type="date" value={form.contractDate} onChange={v=>set("contractDate",v)}/>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textMuted,marginBottom:5,display:"block",textTransform:"uppercase",letterSpacing:".4px" }}>Тип проекта</label>
            <select value={form.projectType||"residential"} onChange={e=>set("projectType",e.target.value)} style={{ width:"100%",background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              <option value="residential">🏠 Жилой интерьер</option>
              <option value="commercial">🏢 Коммерческое помещение</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize:11,fontWeight:600,color:S.textMuted,marginBottom:5,display:"block",textTransform:"uppercase",letterSpacing:".4px" }}>Статус проекта</label>
            <select value={form.status} onChange={e=>set("status",e.target.value)} style={{ width:"100%",background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:8,padding:"10px 12px",color:S.text,fontSize:13 }}>
              {Object.entries(CLIENT_STATUSES).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        </Section>
        <Section title="Заказчик" icon="🏢">
          <Input label="Компания / ФИО" value={form.companyName} onChange={v=>set("companyName",v)} span={2}/>
          <Input label="Директор" value={form.directorName} onChange={v=>set("directorName",v)} span={2}/>
          <Input label="Телефон" type="tel" value={form.phone} onChange={v=>set("phone",v)}/>
          <Input label="WhatsApp" value={form.whatsapp} onChange={v=>set("whatsapp",v)}/>
          <Input label="Email" type="email" value={form.email} onChange={v=>set("email",v)} span={2}/>
        </Section>
        <Section title="Реквизиты" icon="🏦">
          <Input label="ИНН" value={form.inn} onChange={v=>set("inn",v)}/>
          <Input label="КПП" value={form.kpp} onChange={v=>set("kpp",v)}/>
          <Input label="ОГРН" value={form.ogrn} onChange={v=>set("ogrn",v)}/>
          <Input label="Р/с" value={form.bankAccount} onChange={v=>set("bankAccount",v)}/>
          <Input label="Банк" value={form.bankName} onChange={v=>set("bankName",v)}/>
          <Input label="БИК" value={form.bik} onChange={v=>set("bik",v)}/>
          <Input label="Юр. адрес" value={form.legalAddress} onChange={v=>set("legalAddress",v)} span={2}/>
        </Section>
        <Section title="Объект" icon="🏠">
          <Input label="Адрес объекта" value={form.address} onChange={v=>set("address",v)} span={2}/>
          <Input label="Площадь (м²)" type="number" value={form.area} onChange={v=>set("area",v)}/>
          <Input label="Срок (раб. дней)" type="number" value={form.workDays} onChange={v=>set("workDays",v)}/>
          <Input label="Стоимость (₽)" type="number" value={form.totalPrice} onChange={v=>set("totalPrice",v)} span={2}/>
        </Section>
        {tp>0&&(
          <div style={{ background:S.border,borderRadius:14,padding:"18px 22px",border:`1px solid ${S.borderLight}` }}>
            <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:12 }}>Платежи по договору</div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14 }}>
              {[{l:"Аванс 50%",p:.5},{l:"Промежуточный 30%",p:.3},{l:"Итоговый 20%",p:.2}].map((x,i)=>(
                <div key={i}><div style={{ fontSize:11,color:S.textMuted }}>{x.l}</div><div style={{ fontSize:18,fontWeight:800,color:"#b45309",fontFamily:"'JetBrains Mono'" }}>{Math.round(tp*x.p).toLocaleString("ru-RU")} ₽</div></div>
              ))}
            </div>
          </div>
        )}
        <Section title="Заметки" icon="📌" cols={1}>
          <Input value={form.notes} onChange={v=>set("notes",v)} rows={3}/>
        </Section>
        <div style={{ display:"flex",gap:10,justifyContent:"flex-end" }}>
          <Btn variant="ghost" onClick={onCancel}>Отмена</Btn>
          <Btn onClick={()=>onSave(form)} icon="💾">{client.id?"Сохранить":"Добавить"}</Btn>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   CLIENT DETAIL
   ═══════════════════════════════════════════════════════════════════ */
function ClientDetail({ client, onEdit, onDelete, onStages, onFolder, onBrief, onArchive, onSpecs, onSuppliers, onUpdate }) {
  const tp = Number(client.totalPrice)||0;
  const stages = client.stages||[];
  const ac = stages.filter(s=>s.status==="approved").length;
  const pct = stages.length?Math.round((ac/stages.length)*100):0;
  const folderCount = Object.values(client.folder||{}).reduce((s,f)=>s+f.length,0);

  return (
    <div className="au">
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"start",marginBottom:24,flexWrap:"wrap",gap:14 }}>
        <div>
          <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:8 }}>
            <span style={{ fontSize:12,fontFamily:"'JetBrains Mono'",color:S.textMuted,background:S.border,padding:"3px 10px",borderRadius:6 }}>№{client.contractNumber}</span>
            <Badge label={CLIENT_STATUSES[client.status]?.label||client.status} color={CLIENT_STATUSES[client.status]?.color||"#78716c"} />
          </div>
          <h2 style={{ fontSize:26,fontWeight:800,marginBottom:4 }}>{client.companyName||"—"}</h2>
          <p style={{ color:S.textMuted,fontSize:14 }}>{client.directorName} · {client.address}</p>
        </div>
        <div style={{ display:"flex",gap:8,flexWrap:"wrap" }}>
          <Btn variant="secondary" onClick={onEdit} icon="✏️">Редактировать</Btn>
          <Btn onClick={onBrief} icon="📊" variant={client.brief?"secondary":"primary"}>Бриф{client.brief?" ✓":""}</Btn>
          <Btn onClick={onStages} icon="📐">Этапы</Btn>
          <Btn variant="secondary" onClick={onSpecs} icon="📋">Спецификация{(client.specs||[]).length>0?` (${client.specs.length})`:""}</Btn>
          <Btn variant="secondary" onClick={onFolder} icon="📁">Папка ({folderCount})</Btn>
          <Btn variant="ghost" onClick={onSuppliers} icon="🏪">Поставщики</Btn>
          {client.status==="completed"&&<Btn variant="ghost" onClick={onArchive} icon="📦">В архив</Btn>}
          {client.status==="archived"&&<Btn variant="ghost" onClick={onArchive} icon="📤">Из архива</Btn>}
          <Btn variant="danger" size="sm" onClick={()=>onDelete(client.id)} icon="🗑"/>
        </div>
      </div>

      {/* Phase progress */}
      {stages.length>0&&(
        <div className="glow" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:"20px 24px",marginBottom:18 }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14 }}>
            <div style={{ fontSize:14,fontWeight:700 }}>Прогресс проекта — {pct}%</div>
          </div>
          <div style={{ display:"flex",gap:8,flexWrap:"wrap" }}>
            {PROJECT_PHASES.map(ph => {
              const ps = stages.filter(s=>s.phase===ph.id);
              const pa = ps.filter(s=>s.status==="approved").length;
              const pp = ps.length?Math.round((pa/ps.length)*100):0;
              return (
                <div key={ph.id} style={{ flex:1,minWidth:100,background:S.surfaceLight,borderRadius:10,padding:"10px 12px",border:`1px solid ${S.border}` }}>
                  <div style={{ fontSize:10,color:ph.color,fontWeight:700,marginBottom:4 }}>{ph.name}</div>
                  <div style={{ height:4,background:S.border,borderRadius:2,overflow:"hidden",marginBottom:4 }}>
                    <div style={{ height:"100%",background:ph.color,width:`${pp}%`,borderRadius:2 }}/>
                  </div>
                  <div style={{ fontSize:10,color:S.textDim }}>{pa}/{ps.length}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))",gap:14 }}>
        <InfoBlock title="Объект" items={[["Адрес",client.address],["Площадь",client.area?`${client.area} м²`:null],["Срок",client.workDays?`${client.workDays} раб. дн.`:null],["Дата",fmtDate(client.contractDate)]]}/>
        <div style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,padding:"18px 20px" }}>
          <div style={{ fontSize:11,fontWeight:700,color:S.textDim,marginBottom:14,textTransform:"uppercase",letterSpacing:".4px" }}>Финансы</div>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:12 }}>
            <span style={{ fontSize:12,color:S.textDim }}>Стоимость</span>
            <span style={{ fontSize:17,fontWeight:800,color:S.primary,fontFamily:"'JetBrains Mono'" }}>{fmtMoney(tp)}</span>
          </div>
          {tp>0&&[{key:"advance50",label:"Аванс 50%",p:.5},{key:"advance30",label:"Промежуточный 30%",p:.3},{key:"final20",label:"Итоговый 20%",p:.2}].map(pay=>{
            const payments = client.payments||{};
            const paid = !!payments[pay.key];
            const amount = Math.round(tp*pay.p);
            return (
              <div key={pay.key} onClick={()=>{if(onUpdate){const np={...(client.payments||{}), [pay.key]:!paid};onUpdate({...client,payments:np})}}} style={{ display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:8,marginBottom:4,cursor:"pointer",background:paid?`#16a34a10`:"transparent",border:`1px solid ${paid?"#16a34a30":S.border}`,transition:"all .15s" }}>
                <div style={{ width:20,height:20,borderRadius:6,border:`2px solid ${paid?"#16a34a":S.border}`,background:paid?"#16a34a":"transparent",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:"#fff",flexShrink:0,transition:"all .15s" }}>{paid?"✓":""}</div>
                <div style={{ flex:1 }}>
                  <span style={{ fontSize:12,color:paid?S.text:S.textMuted }}>{pay.label}</span>
                </div>
                <span style={{ fontSize:13,fontWeight:600,color:paid?"#4ade80":S.textMuted,fontFamily:"'JetBrains Mono'" }}>{fmtMoney(amount)}</span>
              </div>
            );
          })}
          {tp>0&&(()=>{
            const payments=client.payments||{};
            const received = (payments.advance50?tp*.5:0)+(payments.advance30?tp*.3:0)+(payments.final20?tp*.2:0);
            const remaining = tp - received;
            return (
              <div style={{ display:"flex",justifyContent:"space-between",marginTop:10,paddingTop:10,borderTop:`1px solid ${S.border}` }}>
                <div><div style={{ fontSize:10,color:S.textDim }}>Получено</div><div style={{ fontSize:14,fontWeight:700,color:"#4ade80",fontFamily:"'JetBrains Mono'" }}>{fmtMoney(received)}</div></div>
                <div style={{ textAlign:"right" }}><div style={{ fontSize:10,color:S.textDim }}>Остаток</div><div style={{ fontSize:14,fontWeight:700,color:remaining>0?"#fb923c":"#4ade80",fontFamily:"'JetBrains Mono'" }}>{fmtMoney(remaining)}</div></div>
              </div>
            );
          })()}
        </div>
        <InfoBlock title="Реквизиты" items={[["ИНН",client.inn],["КПП",client.kpp],["ОГРН",client.ogrn],["Банк",client.bankName],["БИК",client.bik]]}/>
        <InfoBlock title="Контакты" items={[["Телефон",client.phone],["WhatsApp",client.whatsapp],["Email",client.email],["Юр. адрес",client.legalAddress]]}/>
      </div>

      {client.notes&&(
        <div style={{ marginTop:14,background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,padding:"16px 20px" }}>
          <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:6 }}>Заметки</div>
          <p style={{ fontSize:13,color:S.text,lineHeight:1.5 }}>{client.notes}</p>
        </div>
      )}

      {(client.timeline||[]).length>0&&(
        <div style={{ marginTop:14,background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:14,padding:"16px 20px" }}>
          <div style={{ fontSize:11,fontWeight:700,color:S.textMuted,textTransform:"uppercase",marginBottom:10 }}>Последние действия</div>
          {(client.timeline||[]).slice(-8).reverse().map(t=>(
            <div key={t.id} style={{ display:"flex",gap:10,fontSize:11,alignItems:"baseline",marginBottom:4 }}>
              <span style={{ color:S.textDim,fontFamily:"'JetBrains Mono'",fontSize:10,flexShrink:0 }}>{fmtTime(t.at)}</span>
              <span style={{ color:S.textMuted }}>{t.stageName&&<strong style={{ color:S.text }}>{t.stageName}: </strong>}{t.detail||t.action}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════════════════════════════ */
export default function App() {
  const [clients,setClients] = useState([]);
  const [team,setTeam] = useState(DEFAULT_TEAM);
  const [settings,setSettings] = useState(DEFAULT_SETTINGS);
  const [suppliers,setSuppliers] = useState(DEFAULT_SUPPLIERS);
  const [loading,setLoading] = useState(true);
  const [view,setView] = useState("list");
  const [cur,setCur] = useState(null);
  const [search,setSearch] = useState("");
  const [filter,setFilter] = useState("all");
  const [showArchive,setShowArchive] = useState(false);
  const [toast,setToast] = useState(null);

  useEffect(()=>{
    Promise.all([loadLocal(STORE_CLIENTS), loadLocal(STORE_TEAM), loadLocal(STORE_SETTINGS), loadLocal(STORE_SUPPLIERS)]).then(([c, t, s, sp]) => {
      if (!c || !c.length) { setClients(DEMO_CLIENTS); saveLocal(STORE_CLIENTS, DEMO_CLIENTS); } else { setClients(c); }
      if (t && t.length) setTeam(t); else saveLocal(STORE_TEAM, DEFAULT_TEAM);
      if (s) setSettings(s); else saveLocal(STORE_SETTINGS, DEFAULT_SETTINGS);
      if (sp && sp.length) setSuppliers(sp); else { setSuppliers(DEFAULT_SUPPLIERS); saveLocal(STORE_SUPPLIERS, DEFAULT_SUPPLIERS); }
      setLoading(false);
    });
  },[]);

  const flash = useCallback((msg,type="success")=>{ setToast({msg,type}); setTimeout(()=>setToast(null),3000) },[]);

  async function handleSave(cl) {
    let up;
    if(cl.id){up=clients.map(c=>c.id===cl.id?cl:c)}else{cl.id=uid();cl.createdAt=new Date().toISOString();cl.contractNumber=(clients.length+1).toString().padStart(3,"0");if(!cl.stages?.length)cl.stages=initStages();if(!cl.folder)cl.folder=initFolder();up=[...clients,cl]}
    setClients(up);await saveLocal(STORE_CLIENTS,up);setView("list");setCur(null);flash(cl.id?"Сохранено":"Добавлен");
  }
  async function handleDelete(id) { if(!confirm("Удалить?"))return; const up=clients.filter(c=>c.id!==id);setClients(up);await saveLocal(STORE_CLIENTS,up);setView("list");setCur(null);flash("Удалён","error") }
  function handleUpdate(cl) { const up=clients.map(c=>c.id===cl.id?cl:c);setClients(up);saveLocal(STORE_CLIENTS,up);setCur(cl) }

  const filtered = clients.filter(c=>{
    const q=search.toLowerCase();
    const ms=!q||[c.companyName,c.directorName,c.phone,c.contractNumber,c.address].some(f=>(f||"").toLowerCase().includes(q));
    const mf=filter==="all"||c.status===filter;
    const notArchived = showArchive || c.status !== "archived";
    return ms&&mf&&notArchived;
  });

  const archiveCount = clients.filter(c=>c.status==="archived").length;

  const stats = {
    total:clients.length,
    active:clients.filter(c=>!["completed","cancelled"].includes(c.status)).length,
    revenue:clients.filter(c=>c.status!=="cancelled").reduce((s,c)=>s+(Number(c.totalPrice)||0),0),
    pending:clients.reduce((s,c)=>s+(c.stages||[]).filter(st=>st.status==="review").length,0),
    revisions:clients.reduce((s,c)=>s+(c.stages||[]).filter(st=>st.status==="revision").length,0),
  };

  if(loading) return (
    <div style={{ display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:S.surfaceLight,color:S.text,fontFamily:"'Outfit',sans-serif" }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ width:44,height:44,border:`3px solid ${S.border}`,borderTopColor:"${S.primary}",borderRadius:"50%",animation:"spin .7s linear infinite",margin:"0 auto 18px" }}/>
        <p style={{ color:S.textMuted,fontSize:14 }}>Загрузка CRM...</p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // Financial totals across all projects
  const finance = {
    totalRevenue: clients.filter(c=>c.status!=="cancelled").reduce((s,c)=>s+(Number(c.totalPrice)||0),0),
    totalCosts: clients.reduce((s,c)=>s+(c.stages||[]).reduce((ss,st)=>ss+(st.cost||0),0),0),
  };
  finance.profit = finance.totalRevenue - finance.totalCosts;
  finance.margin = finance.totalRevenue > 0 ? Math.round((finance.profit / finance.totalRevenue) * 100) : 0;

  return (
    <div style={{ minHeight:"100vh",background:S.surface,color:S.text,fontFamily:"'Outfit',sans-serif" }}>
      <style>{CSS}</style>
      <Toast msg={toast?.msg} type={toast?.type}/>

      <header style={{ padding:"14px 28px",borderBottom:`1px solid ${S.border}`,background:"#1A1917",position:"sticky",top:0,zIndex:50,display:"flex",alignItems:"center",justifyContent:"space-between" }}>
        <div style={{ display:"flex",alignItems:"center",gap:16 }}>
          <div style={{ width:40,height:40,borderRadius:10,background:`linear-gradient(135deg,${S.primary},${S.primaryDark})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,color:"#fff",letterSpacing:1 }}>DE</div>
          <div>
            <div className="studio-logo" style={{ fontSize:15,color:"#C4A035" }}>{STUDIO.name}</div>
            <div style={{ fontSize:9,color:"#888",fontWeight:500,textTransform:"uppercase",letterSpacing:"1.5px" }}>{STUDIO.subtitle}</div>
          </div>
        </div>
        <div style={{ display:"flex",gap:6,alignItems:"center" }}>
          {view==="team"?<Btn variant="primary" size="sm" icon="👥">Команда</Btn>:<Btn variant="ghost" size="sm" icon="👥" onClick={()=>setView("team")} style={{color:"#ccc",borderColor:"#444"}}>Команда</Btn>}
          <Btn variant="ghost" size="sm" icon="🏪" onClick={()=>setView("suppliers")} style={{color:"#ccc",borderColor:"#444"}}>Поставщики</Btn>
          <NotificationBell clients={clients}/>
          {view!=="list"&&view!=="team"&&view!=="suppliers"&&<Btn variant="ghost" size="sm" onClick={()=>{setView("list");setCur(null)}} style={{color:"#ccc",borderColor:"#444"}}>← Проекты</Btn>}
          <Btn variant="ghost" size="sm" onClick={async()=>{if(confirm("Сбросить на демо?")){setClients(DEMO_CLIENTS);await saveLocal(STORE_CLIENTS,DEMO_CLIENTS);flash("Сброшено","info")}}} style={{color:"#ccc",borderColor:"#444"}}>⟳</Btn>
        </div>
      </header>

      <div style={{ padding:"22px 28px",maxWidth:1360,margin:"0 auto" }}>

        {/* ── TEAM VIEW ── */}
        {view==="team"&&(
          <TeamPanel team={team} clients={clients} settings={settings}
            onUpdateTeam={t=>{setTeam(t);saveLocal(STORE_TEAM,t)}}
            onUpdateSettings={(ns)=>{setSettings(ns);saveLocal(STORE_SETTINGS,ns)}}
            onClose={()=>setView("list")} flash={flash}/>
        )}

        {view==="list"&&(
          <>
            {/* Financial overview strip */}
            <div className="au glow" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:"18px 24px",marginBottom:18,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12 }}>
              <div>
                <div style={{ fontSize:11,color:S.textDim,fontWeight:600,textTransform:"uppercase",letterSpacing:".5px" }}>Финансы студии</div>
              </div>
              <div style={{ display:"flex",gap:24 }}>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:10,color:S.textDim }}>Выручка</div>
                  <div style={{ fontSize:18,fontWeight:800,color:"#4ade80",fontFamily:"'JetBrains Mono'" }}>{(finance.totalRevenue/1000).toFixed(0)}К ₽</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:10,color:S.textDim }}>Затраты</div>
                  <div style={{ fontSize:18,fontWeight:800,color:"#fb923c",fontFamily:"'JetBrains Mono'" }}>{(finance.totalCosts/1000).toFixed(0)}К ₽</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:10,color:S.textDim }}>Прибыль</div>
                  <div style={{ fontSize:18,fontWeight:800,color:S.primaryLight,fontFamily:"'JetBrains Mono'" }}>{(finance.profit/1000).toFixed(0)}К ₽</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:10,color:S.textDim }}>Маржа</div>
                  <div style={{ fontSize:18,fontWeight:800,color:finance.margin>50?"#4ade80":"#f59e0b",fontFamily:"'JetBrains Mono'" }}>{finance.margin}%</div>
                </div>
              </div>
            </div>

            <div style={{ display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:12,marginBottom:22 }}>
              {[
                {icon:"📋",label:"Проектов",value:stats.total,color:"#6366f1",d:0},
                {icon:"🔥",label:"Активных",value:stats.active,color:"#f59e0b",d:50},
                {icon:"👥",label:"Команда",value:team.length,color:S.primaryLight,d:100},
                {icon:"⏳",label:"Согласование",value:stats.pending,color:"#a78bfa",d:150},
                {icon:"⚠️",label:"Правки",value:stats.revisions,color:"#fb923c",d:200},
              ].map((s,i)=>(
                <div key={i} className="au glow" style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:16,padding:"18px 20px",animationDelay:`${s.d}ms` }}>
                  <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                    <div style={{ width:40,height:40,borderRadius:12,fontSize:19,background:`${s.color}12`,display:"flex",alignItems:"center",justifyContent:"center",border:`1px solid ${s.color}25` }}>{s.icon}</div>
                    <div>
                      <div style={{ fontSize:10,color:S.textDim,fontWeight:500 }}>{s.label}</div>
                      <div style={{ fontSize:22,fontWeight:800,color:s.color,fontFamily:"'JetBrains Mono'",letterSpacing:"-.5px" }}>{s.value}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display:"flex",gap:10,marginBottom:16,flexWrap:"wrap",alignItems:"center" }}>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Поиск..." style={{ flex:1,minWidth:200,background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:10,padding:"11px 16px",color:S.text,fontSize:13 }}/>
              <select value={filter} onChange={e=>setFilter(e.target.value)} style={{ background:S.surfaceLight,border:`1px solid ${S.border}`,borderRadius:10,padding:"11px 16px",color:S.text,fontSize:13,minWidth:160 }}>
                <option value="all">Все статусы</option>
                {Object.entries(CLIENT_STATUSES).filter(([k])=>k!=="archived").map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
              </select>
              {archiveCount>0&&(
                <button onClick={()=>setShowArchive(!showArchive)} style={{ padding:"10px 14px",borderRadius:10,fontSize:12,fontWeight:600,cursor:"pointer",background:showArchive?`${S.border}`:"transparent",color:showArchive?S.text:S.textDim,border:`1px solid ${S.border}` }}>
                  📦 Архив ({archiveCount}){showArchive?" ✓":""}
                </button>
              )}
              <Btn onClick={()=>{setCur(emptyClient());setView("form")}} icon="➕" size="lg">Новый проект</Btn>
            </div>

            {filtered.length===0?(
              <div className="au" style={{ textAlign:"center",padding:"70px 20px",color:S.textMuted,background:S.surfaceLight,borderRadius:18,border:`1px solid ${S.border}` }}>
                <div style={{ fontSize:48,marginBottom:14 }}>📋</div>
                <div style={{ fontSize:18,fontWeight:700,color:S.textMuted }}>Пока пусто</div>
              </div>
            ):(
              <div style={{ background:S.surfaceLight,borderRadius:16,border:`1px solid ${S.border}`,overflow:"hidden" }}>
                <div style={{ overflowX:"auto" }}>
                  <table style={{ width:"100%",borderCollapse:"collapse" }}>
                    <thead>
                      <tr style={{ borderBottom:`1px solid ${S.border}` }}>
                        {["№","Клиент","Объект","Сумма","Затраты","Прогресс","Статус",""].map(h=>(
                          <th key={h} style={{ padding:"13px 16px",textAlign:"left",fontSize:10,fontWeight:700,color:S.textDim,textTransform:"uppercase",letterSpacing:".6px" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((c,idx)=>{
                        const st=c.stages||[];const ap=st.filter(s=>s.status==="approved").length;const pp=st.length?Math.round((ap/st.length)*100):0;
                        const hasRevision=st.some(s=>s.status==="revision");
                        const hasReview=st.some(s=>s.status==="review");
                        const projectCost=st.reduce((s,stg)=>s+(stg.cost||0),0);
                        return (
                          <tr key={c.id} className="hovrow" onClick={()=>{setCur(c);setView("detail")}} style={{ borderBottom:`1px solid ${S.surface}`,cursor:"pointer",animation:`fadeUp .3s ease-out ${idx*30}ms both` }}>
                            <td style={{ padding:"15px 16px",fontSize:12,color:S.textDim,fontFamily:"'JetBrains Mono'" }}>{c.contractNumber}</td>
                            <td style={{ padding:"15px 16px" }}><div style={{ fontSize:14,fontWeight:700 }}>{c.companyName||"—"}</div><div style={{ fontSize:11,color:S.textDim }}>{c.directorName}</div></td>
                            <td style={{ padding:"15px 16px" }}><div style={{ fontSize:13 }}>{c.address||"—"}</div><div style={{ fontSize:11,color:S.textDim }}>{c.area?`${c.area} м²`:""}</div></td>
                            <td style={{ padding:"15px 16px",fontSize:14,fontWeight:700,fontFamily:"'JetBrains Mono'",color:S.text }}>{c.totalPrice?fmtMoney(c.totalPrice):"—"}</td>
                            <td style={{ padding:"15px 16px",fontSize:12,fontFamily:"'JetBrains Mono'",color:projectCost>0?"#fb923c":S.textDim }}>{projectCost>0?fmtMoney(projectCost):"—"}</td>
                            <td style={{ padding:"15px 16px" }}>
                              <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                                <div style={{ flex:1,height:5,background:S.border,borderRadius:3,overflow:"hidden",minWidth:50 }}>
                                  <div style={{ height:"100%",background:pp===100?"#22c55e":"#b45309",width:`${pp}%`,borderRadius:3 }}/>
                                </div>
                                <span style={{ fontSize:11,fontWeight:600,color:S.textMuted,fontFamily:"'JetBrains Mono'" }}>{pp}%</span>
                                {hasRevision&&<span title="Есть правки">⚠️</span>}
                                {hasReview&&<span title="Ждёт согласования">⏳</span>}
                              </div>
                            </td>
                            <td style={{ padding:"15px 16px" }}><Badge label={CLIENT_STATUSES[c.status]?.label||c.status} color={CLIENT_STATUSES[c.status]?.color}/></td>
                            <td style={{ padding:"15px 16px" }} onClick={e=>e.stopPropagation()}><Btn variant="ghost" size="sm" onClick={()=>{setCur(c);setView("form")}}>✏️</Btn></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {view==="detail"&&cur&&<ClientDetail client={cur} onEdit={()=>setView("form")} onDelete={handleDelete} onStages={()=>setView("stages")} onFolder={()=>setView("folder")} onBrief={()=>setView("brief")} onSpecs={()=>setView("specs")} onSuppliers={()=>setView("suppliers")} onUpdate={c=>{handleUpdate(c);setCur(c)}} onArchive={()=>{const ns=cur.status==="archived"?"completed":"archived";const up={...cur,status:ns};handleUpdate(up);setCur(up);flash(ns==="archived"?"Проект в архиве":"Проект восстановлён","info")}}/>}
        {view==="form"&&cur&&<ClientForm client={cur} onSave={handleSave} onCancel={()=>setView(cur.id?"detail":"list")}/>}
        {view==="stages"&&cur&&<StagePanel client={cur} team={team} settings={settings} flash={flash} onUpdate={handleUpdate} onBack={()=>setView("detail")}/>}
        {view==="folder"&&cur&&<ProjectFolder client={cur} onUpdate={handleUpdate} onClose={()=>setView("detail")}/>}
        {view==="brief"&&cur&&<BriefEditor client={cur} onUpdate={handleUpdate} onClose={()=>setView("detail")}/>}
        {view==="specs"&&cur&&<SpecTable client={cur} suppliers={suppliers} onUpdate={handleUpdate} onClose={()=>setView("detail")}/>}
        {view==="suppliers"&&<SuppliersPanel suppliers={suppliers} onUpdate={sp=>{setSuppliers(sp);saveLocal(STORE_SUPPLIERS,sp)}} onClose={()=>setView(cur?"detail":"list")} onShare={s=>flash(`Карточка «${s.name}» — ссылка скопирована`,"info")}/>}
      </div>
    </div>
  );
}
