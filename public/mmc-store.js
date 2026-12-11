(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMC_STORE = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STORAGE_KEY = 'mmc_barbershop_db_v1';
  var MAX_MASTER_WORKS = 10;

  var PRESET_IMAGES = [
    { label: 'Мастер Марина', src: 'img/master-marina.webp' },
    { label: 'Мастер Ирина', src: 'img/master-irina.webp' },
    { label: 'Мастер Виктория', src: 'img/master-victoria.webp' },
    { label: 'Мастер Иван', src: 'img/master-ivan.webp' },
    { label: 'Мастер Александр', src: 'img/master-alexander.webp' },
    { label: 'Мастер Эмануил', src: 'img/master-emanuil.webp' },
    { label: 'Фейд и борода', src: 'img/look-1.webp' },
    { label: 'Мужская завивка', src: 'img/look-2.webp' },
    { label: 'Текстурный кроп', src: 'img/look-4.webp' },
    { label: 'Королевское бритьё', src: 'img/look-5.webp' },
    { label: 'Интерьер зала (кресла)', src: 'img/hero-interior.webp' },
    { label: 'Фасад Mari Men\'s Cuts', src: 'img/space-facade.webp' },
    { label: 'Зона ожидания и Xbox', src: 'img/space-lounge.webp' },
    { label: 'Инструменты JRL', src: 'img/space-tools.webp' },
    { label: 'Стойка ресепшн', src: 'img/space-reception.webp' },
    { label: 'Подарочный сертификат', src: 'img/showcase-gift.webp' },
    { label: 'Стайлинг Morgan\'s', src: 'img/showcase-morgans.webp' },
    { label: 'Тоники Reuzel', src: 'img/showcase-reuzel.webp' },
    { label: 'Лосьон Proraso', src: 'img/showcase-proraso.webp' },
    { label: 'Витрина Morgan\'s и масел', src: 'img/showcase-vitrine.webp' }
  ];

  var SERVICE_ICON_OPTIONS = [
    { value: 'scissors', label: 'Ножницы' },
    { value: 'clipper', label: 'Машинка' },
    { value: 'child', label: 'Детская' },
    { value: 'wave', label: 'Завивка' },
    { value: 'brush', label: 'Кисть / Тонировка' },
    { value: 'razor', label: 'Бритва' },
    { value: 'beard', label: 'Борода' },
    { value: 'chair', label: 'Комплекс' },
    { value: 'spa', label: 'Уход / Ваксинг' }
  ];

  var SPECIALTY_OPTIONS = [
    { value: 'fade', label: 'Фейд и короткие' },
    { value: 'beard', label: 'Борода и бритьё' },
    { value: 'texture', label: 'Сложные формы' }
  ];

  var PROMO_DISPLAY_MODES = [
    { value: 'always', label: 'Постоянно: на странице и внизу экрана' },
    { value: 'once', label: 'Разовый баннер (1 раз за визит + на странице)' },
    { value: 'inline', label: 'Только вывеска на странице' },
    { value: 'sticky', label: 'Только закреплённый баннер внизу экрана' },
    { value: 'off', label: 'Выключено' }
  ];

  var PROMO_TARGET_OPTIONS = [
    { value: '#showcase', label: 'Витрина косметики и сертификатов (#showcase)' },
    { value: '#services', label: 'Услуги и цены (#services)' },
    { value: '#masters', label: 'Мастера (#masters)' },
    { value: '#reviews', label: 'Отзывы гостей (#reviews)' },
    { value: '#contacts', label: 'Контакты и запись (#contacts)' }
  ];

  var PROMO_TIMER_TYPES = [
    { value: 'none', label: 'Без таймера (обычная вывеска)' },
    { value: 'visit', label: 'Персональный таймер (30–60 мин с входа на сайт)' },
    { value: 'deadline', label: 'Календарный дедлайн (до конкретной даты)' }
  ];

  var PROMO_EXPIRY_BEHAVIORS = [
    { value: 'hide', label: 'Скрыть вывеску после окончания' },
    { value: 'keep', label: 'Оставить как обычную акцию без таймера' }
  ];

  var DEFAULT_DATA = {
    version: 1,
    services: {
      left: [
        {
          id: 'haircuts',
          title: 'СТРИЖКИ',
          items: [
            { id: 'svc-1', name: 'Мужская стрижка', price: 1700, icon: 'scissors', desc: '' },
            { id: 'svc-2', name: 'Удлинённая стрижка', price: 1900, icon: 'scissors', desc: '' },
            { id: 'svc-3', name: 'Стрижка машинкой', price: 900, icon: 'clipper', desc: '' },
            { id: 'svc-4', name: 'Детская стрижка (до 10 лет)', price: 1300, icon: 'child', desc: '' },
            { id: 'svc-5', name: 'Мужская химическая завивка', price: 3500, icon: 'wave', desc: '' },
            { id: 'svc-6', name: 'Камуфляж седины', price: 1200, icon: 'brush', desc: '' }
          ]
        },
        {
          id: 'beard',
          title: 'БОРОДА И БРИТЬЁ',
          items: [
            { id: 'svc-7', name: 'Королевское бритьё', price: 1400, icon: 'razor', desc: '' },
            { id: 'svc-8', name: 'Моделирование бороды', price: 1200, icon: 'beard', desc: '' },
            { id: 'svc-9', name: 'Тонировка бороды', price: 1000, icon: 'brush', desc: '' }
          ]
        }
      ],
      right: [
        {
          id: 'complexes',
          title: 'КОМПЛЕКСЫ И УХОД',
          items: [
            {
              id: 'svc-10',
              name: 'Стрижка + Моделирование бороды',
              desc: 'Мужская стрижка, мытьё головы, оформление бороды и укладка',
              price: 2600,
              icon: 'chair'
            },
            {
              id: 'svc-11',
              name: 'Стрижка + Королевское бритьё',
              desc: 'Стрижка, горячее полотенце, бритьё опасной бритвой и уход',
              price: 2800,
              icon: 'chair'
            },
            {
              id: 'svc-12',
              name: 'Стрижка + Борода + Тонировка',
              desc: 'Полный апгрейд формы и естественный камуфляж седины',
              price: 3400,
              icon: 'chair'
            },
            {
              id: 'svc-13',
              name: 'Отец и сын',
              desc: 'Две стрижки одновременно — для вас и ребёнка до 10 лет',
              price: 2700,
              icon: 'chair'
            },
            {
              id: 'svc-14',
              name: 'Стрижка + Уход за кожей лица',
              desc: 'Скраб, чёрная маска, тонизация и укладка стайлингом',
              price: 2500,
              icon: 'spa'
            },
            {
              id: 'svc-15',
              name: 'Ваксинг комплекс (3 зоны)',
              desc: 'Коррекция носа, ушей и межбровья горячим воском',
              price: 900,
              icon: 'spa'
            }
          ]
        }
      ]
    },
    masters: [
      {
        id: 'marina',
        name: 'Марина',
        category: 'Арт-директор',
        reviews: '★ 5.0 (343 отзыва)',
        price: 2500,
        img: 'img/master-marina.webp',
        cardDesc: 'Мужские и женские формы, сложные текстуры, подбор образа.',
        spec: 'Основатель MMC БАРБЕРШОП. Работает с мужскими и женскими формами, сложными текстурами, мужской химической завивкой и подбором образа.',
        specialties: ['texture'],
        skills: ['Мужские и женские формы', 'Химическая завивка', 'Сложные текстуры', 'Подбор образа'],
        note: 'Точный прайс на допуслуги и свободные окна к мастеру откроются при выборе «Марина» в YClients.',
        works: [
          {
            src: 'img/look-2.webp',
            title: 'Мужская химическая завивка',
            desc: 'Упругий текстурный завиток с мягким сужением на висках и затылке.'
          },
          {
            src: 'img/look-1.webp',
            title: 'Скин-фейд и оформление бороды',
            desc: 'Чёткая геометрия бороды, плавный переход с нуля и укладка верха.'
          },
          {
            src: 'img/look-4.webp',
            title: 'Текстурный кроп',
            desc: 'Рваная текстура чёлки и плотная матовая укладка для густых волос.'
          },
          {
            src: 'img/look-5.webp',
            title: 'Стрижка + королевское бритьё',
            desc: 'Классическая форма ножницами, горячее полотенце и опасная бритва.'
          }
        ]
      },
      {
        id: 'irina',
        name: 'Ирина',
        category: 'Барбер-эксперт',
        reviews: '★ 5.0 (131 отзыв)',
        price: 2000,
        img: 'img/master-irina.webp',
        cardDesc: 'Классические и современные стрижки, оформление бороды, укладка.',
        spec: 'Классические и современные мужские стрижки, чистое оформление бороды, камуфляж седины и финишная укладка.',
        specialties: ['beard', 'texture'],
        skills: ['Классика', 'Стрижка + борода', 'Тонировка седины', 'Укладка'],
        note: 'Точный прайс на допуслуги и свободные окна к мастеру откроются при выборе «Ирина» в YClients.',
        works: [
          {
            src: 'img/look-1.webp',
            title: 'Классический фейд + борода',
            desc: 'Ровный переход без резких границ и чёткий контур бороды.'
          },
          {
            src: 'img/look-5.webp',
            title: 'Моделирование и тонировка бороды',
            desc: 'Выведение скуловой линии и естественный оттенок без переходов.'
          },
          {
            src: 'img/look-4.webp',
            title: 'Короткая стрижка с акцентом на чёлку',
            desc: 'Аккуратная форма, которая держит объём без сложного стайлинга.'
          }
        ]
      },
      {
        id: 'victoria',
        name: 'Виктория',
        category: 'Старший барбер',
        reviews: '★ 5.0 (69 отзывов)',
        price: 1700,
        img: 'img/master-victoria.webp',
        cardDesc: 'Фейд, короткие формы, моделирование бороды и уход за кожей.',
        spec: 'Чистый скин-фейд, короткие формы, моделирование бороды и комплексный уход за кожей лица.',
        specialties: ['fade', 'beard'],
        skills: ['Скин-фейд', 'Кроп', 'Борода', 'Ваксинг и уход'],
        note: 'Точный прайс на допуслуги и свободные окна к мастеру откроются при выборе «Виктория» в YClients.',
        works: [
          {
            src: 'img/look-1.webp',
            title: 'Низкий скин-фейд и борода',
            desc: 'Чистое сведение в ноль и аккуратный переход в длину бороды.'
          },
          {
            src: 'img/look-4.webp',
            title: 'Кроп с плотной окантовкой',
            desc: 'Контроль жёстких волос и графичная линия лба.'
          },
          {
            src: 'img/look-2.webp',
            title: 'Текстура на вьющихся волосах',
            desc: 'Подчёркнутый природный завиток и удлинённая верхняя зона.'
          },
          {
            src: 'img/look-5.webp',
            title: 'Чистый контур и уход за кожей',
            desc: 'Доработка опасной бритвой, горячее полотенце и успокаивающий тоник.'
          }
        ]
      },
      {
        id: 'ivan',
        name: 'Иван',
        category: 'Барбер',
        reviews: '',
        price: 1700,
        img: 'img/master-ivan.webp',
        cardDesc: 'Мужские стрижки, кроп, оформление бороды и усов.',
        spec: 'Чёткие мужские стрижки, текстурный кроп, аккуратное оформление бороды и усов на каждый день.',
        specialties: ['fade', 'beard'],
        skills: ['Текстурный кроп', 'Короткие стрижки', 'Оформление бороды'],
        note: 'Точный прайс на допуслуги и свободные окна к мастеру откроются при выборе «Иван» в YClients.',
        works: [
          {
            src: 'img/look-4.webp',
            title: 'Текстурный кроп',
            desc: 'Короткие виски и структурированная макушка на каждый день.'
          },
          {
            src: 'img/look-1.webp',
            title: 'Средний фейд + борода',
            desc: 'Сбалансированные пропорции стрижки и плотной бороды.'
          },
          {
            src: 'img/look-5.webp',
            title: 'Аккуратная борода и усы',
            desc: 'Сведение длины насадками и чёткая линия шеи опасной бритвой.'
          }
        ]
      },
      {
        id: 'alexander',
        name: 'Александр',
        category: 'Барбер',
        reviews: '',
        price: 1700,
        img: 'img/master-alexander.webp',
        cardDesc: 'Классические формы, укладка, бритьё опасной бритвой.',
        spec: 'Классические мужские силуэты, работа ножницами, укладка стайлингом и королевское бритьё опасной бритвой.',
        specialties: ['beard', 'texture'],
        skills: ['Классика ножницами', 'Королевское бритьё', 'Укладка'],
        note: 'Точный прайс на допуслуги и свободные окна к мастеру откроются при выборе «Александр» в YClients.',
        works: [
          {
            src: 'img/look-5.webp',
            title: 'Королевское бритьё и окантовка',
            desc: 'Классическое бритьё опасной бритвой с распариванием и уходом.'
          },
          {
            src: 'img/look-1.webp',
            title: 'Классическая форма с укладкой',
            desc: 'Чистый объём сверху, уложенный матовой глиной.'
          },
          {
            src: 'img/look-4.webp',
            title: 'Укороченная классика ножницами',
            desc: 'Естественный силуэт без лишнего объёма по бокам.'
          }
        ]
      },
      {
        id: 'emanuil',
        name: 'Эмануил',
        category: 'Барбер',
        reviews: '',
        price: 1700,
        img: 'img/master-emanuil.webp',
        cardDesc: 'Фейд, текстурные стрижки, моделирование бороды.',
        spec: 'Плавный фейд, динамичные текстурные стрижки, моделирование бороды и работа с плотными волосами.',
        specialties: ['fade', 'texture'],
        skills: ['Плавный фейд', 'Удлинённые формы', 'Борода'],
        note: 'Точный прайс на допуслуги и свободные окна к мастеру откроются при выборе «Эмануил» в YClients.',
        works: [
          {
            src: 'img/look-1.webp',
            title: 'Высокий фейд и борода',
            desc: 'Контрастный переход с акцентом на форму верхней зоны.'
          },
          {
            src: 'img/look-2.webp',
            title: 'Удлинённая текстура на кудрях',
            desc: 'Работа с плотным завитком и естественным объёмом.'
          },
          {
            src: 'img/look-4.webp',
            title: 'Спортивный кроп',
            desc: 'Чёткая фронтальная линия и минимальная укладка по утрам.'
          }
        ]
      }
    ],
    lookbook: [
      {
        id: 'look-1',
        src: 'img/look-1.webp',
        alt: 'Фейд и борода — работа мастеров MMC Барбершоп',
        caption: 'Фейд и борода'
      },
      {
        id: 'look-2',
        src: 'img/look-2.webp',
        alt: 'Мужская завивка — работа мастеров MMC Барбершоп',
        caption: 'Мужская завивка'
      },
      {
        id: 'look-3',
        src: 'img/hero-interior.webp',
        alt: 'Рабочий зал MMC Барбершоп с красными креслами в Находке',
        caption: 'Рабочий зал MMC'
      },
      {
        id: 'look-4',
        src: 'img/look-4.webp',
        alt: 'Кроп — работа мастеров MMC Барбершоп',
        caption: 'Кроп'
      },
      {
        id: 'look-5',
        src: 'img/look-5.webp',
        alt: 'Бритьё опасной бритвой в MMC Барбершоп',
        caption: 'Бритьё'
      },
      {
        id: 'look-6',
        src: 'img/space-lounge.webp',
        alt: 'Зона ожидания с кожаным диваном, ТВ и Xbox в MMC Барбершоп',
        caption: 'Зона ожидания и Xbox'
      },
      {
        id: 'look-7',
        src: 'img/space-facade.webp',
        alt: 'Вывеска Mari Men\'s Cuts на ул. Комсомольской, 32Б в Находке',
        caption: 'Фасад на Комсомольской, 32Б'
      },
      {
        id: 'look-8',
        src: 'img/space-tools.webp',
        alt: 'Профессиональные машинки и триммеры JRL на рабочем месте барбера',
        caption: 'Инструмент барберов JRL'
      }
    ],
    contacts: {
      city: 'г. Находка',
      street: 'ул. Комсомольская, 32Б',
      phone: '+7 (914) 000-00-00',
      hoursLabel: 'Работаем ежедневно',
      hoursValue: 'с 10:00 до 20:00',
      heroHoursShort: 'Ежедневно 10:00–20:00',
      telegramUrl: 'https://t.me/',
      vkUrl: 'https://vk.com/',
      maxUrl: 'https://max.ru/'
    },
    inclusions: [
      {
        id: 'inc-1',
        title: 'Консультация барбера',
        desc: 'Подбираем форму с учётом роста волос и утренней укладки.'
      },
      {
        id: 'inc-2',
        title: 'Мытьё головы и уход',
        desc: 'Очищение шампунем и кондиционером до и после стрижки.'
      },
      {
        id: 'inc-3',
        title: 'Доработка контуров и сушка',
        desc: 'Окантовка триммером и укладка феном; борода и опасная бритва — по прайсу отдельно.'
      },
      {
        id: 'inc-4',
        title: 'Кофе и зона ожидания',
        desc: 'Зерновой кофе, напитки и игровая приставка перед визитом.'
      }
    ],
    reviews: [
      {
        id: 'rev-1',
        author: 'Сергей',
        source: '2ГИС',
        rating: '5.0',
        master: 'Марина',
        visit: 'Мужская стрижка',
        text: '«Хороший салон, приятная обстановка, приветливый персонал, компетентный мастер — делали стрижку с Мариной, всё очень понравилось.»'
      },
      {
        id: 'rev-2',
        author: 'Гость барбершопа',
        source: '2ГИС',
        rating: '5.0',
        master: 'Иван',
        visit: 'Исправление стрижки',
        text: '«Записался в тот же день к Ивану после неудачной стрижки в другом месте. Мастер смело взялся исправить ситуацию и спас форму — теперь хожу только к Ивану.»'
      },
      {
        id: 'rev-3',
        author: 'Гость барбершопа',
        source: '2ГИС',
        rating: '5.0',
        master: 'Александр',
        visit: 'Текстурная стрижка и укладка',
        text: '«Был у мастера Александра. Сделал всё отлично, красивую текстуру, дал понятные рекомендации по укладке и полезные советы по уходу.»'
      },
      {
        id: 'rev-4',
        author: 'Постоянный гость',
        source: '2ГИС',
        rating: '5.0',
        master: 'Ирина и Виктория',
        visit: 'Удлинённый цезарь и кроп',
        text: '«Был у разных мастеров — у Ирины и Виктории. Стрижки были разные: удлинённый цезарь и кроп, но результат и атмосфера понравились у обеих.»'
      }
    ],
    showcase: [
      {
        id: 'item-gift',
        kicker: 'Подарок · в зале и онлайн',
        title: 'Подарочный сертификат MMC',
        priceLabel: 'от 1 700 ₽',
        desc: 'На любую услугу или фиксированный номинал: плотный чёрный конверт с сургучной печатью у администратора.',
        src: 'img/showcase-gift.webp',
        alt: 'Подарочный сертификат MMC Барбершоп в чёрном конверте с сургучной печатью'
      },
      {
        id: 'item-morgans',
        kicker: 'Стайлинг · Великобритания',
        title: 'Morgan\'s: глина, паста и фибра',
        priceLabel: 'в наличии в зале',
        desc: 'Texture Clay с плотной матовой фиксацией, пластичный Styling Fibre и матовая паста Matt Paste с нотами апельсина.',
        src: 'img/showcase-morgans.webp',
        alt: 'Баночки стайлинга Morgan\'s Texture Clay, Styling Fibre и Matt Paste в наличии в MMC'
      },
      {
        id: 'item-reuzel',
        kicker: 'Тоники · Нидерланды',
        title: 'Reuzel Grooming & Hair Tonic',
        priceLabel: 'в наличии в зале',
        desc: 'Grooming Tonic для объёма и фиксации при укладке феном и классический освежающий Hair Tonic для тонизации кожи головы.',
        src: 'img/showcase-reuzel.webp',
        alt: 'Тоники для укладки и волос Reuzel Grooming Tonic и Hair Tonic в витрине MMC'
      },
      {
        id: 'item-proraso',
        kicker: 'Уход · Италия',
        title: 'Proraso & уход после бритья',
        priceLabel: 'в наличии в зале',
        desc: 'Классический итальянский лосьон Proraso с эвкалиптом и ментолом, а также помады Morgan\'s и сыворотки на витрине.',
        src: 'img/showcase-proraso.webp',
        alt: 'Лосьон после бритья Proraso Firenze с эвкалиптом и ментолом в MMC Барбершоп'
      }
    ],
    promos: {
      items: [
        {
          id: 'promo-cosmetics',
          active: true,
          displayMode: 'always',
          kicker: 'Акция в зале',
          title: 'Скидка 10% на стрижку при покупке косметики',
          details: 'Возьмите стайлинг Morgan\'s, тоник Reuzel или уход Proraso во время визита — применим скидку на стрижку сразу на стойке.',
          validUntil: 'Акция визита',
          ctaText: 'К витрине',
          ctaHref: '#showcase',
          timerType: 'visit',
          timerMinutes: 45,
          timerEndAt: '',
          onExpire: 'keep'
        },
        {
          id: 'promo-holiday',
          active: false,
          displayMode: 'once',
          kicker: 'Новогодняя акция',
          title: 'Скидки к Новому году на комплексы и сертификаты',
          details: 'Выгодные условия на комбо «Стрижка + Борода» и подарочные сертификаты в чёрном конверте с сургучной печатью.',
          validUntil: 'До 31 декабря',
          ctaText: 'Услуги и цены',
          ctaHref: '#services',
          timerType: 'deadline',
          timerMinutes: 45,
          timerEndAt: '2026-12-31T20:00',
          onExpire: 'hide'
        }
      ]
    }
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function getDefaultData() {
    return clone(DEFAULT_DATA);
  }

  function formatPrice(value) {
    if (value === null || value === undefined || value === '') {
      return '—';
    }
    var num = typeof value === 'number' ? value : parseInt(String(value).replace(/[^\d]/g, ''), 10);
    if (!isFinite(num) || num <= 0) {
      return '—';
    }
    return 'от ' + String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  }

  function normalizePhoneHref(phoneText) {
    var digits = String(phoneText || '').replace(/[^\d+]/g, '');
    if (!digits) return '+79140000000';
    var onlyDigits = digits.replace(/\+/g, '');
    if (onlyDigits.length === 11 && onlyDigits.charAt(0) === '8') {
      return '+7' + onlyDigits.slice(1);
    }
    return digits.charAt(0) === '+' ? digits : '+' + onlyDigits;
  }

  function buildMasterRoleText(master) {
    var cat = String(master && master.category ? master.category : '').trim();
    var rev = String(master && master.reviews ? master.reviews : '').trim();
    if (cat && rev) return cat + ' · ' + rev;
    return cat || rev || 'Барбер MMC';
  }

  function normalizeServiceGroupList(rawGroups, fallbackGroups) {
    if (!Array.isArray(rawGroups) || !rawGroups.length) {
      return clone(fallbackGroups);
    }
    return rawGroups.map(function (group, gIdx) {
      var fallback = fallbackGroups[gIdx] || { id: 'group-' + (gIdx + 1), title: 'УСЛУГИ', items: [] };
      var items = Array.isArray(group && group.items)
        ? group.items
            .filter(function (item) {
              return item && String(item.name || '').trim().length > 0;
            })
            .map(function (item, iIdx) {
              var numPrice = parseInt(String(item.price || '0').replace(/[^\d]/g, ''), 10);
              return {
                id: String(item.id || (fallback.id + '-' + (iIdx + 1))),
                name: String(item.name).trim(),
                price: isFinite(numPrice) && numPrice > 0 ? numPrice : 1000,
                icon: String(item.icon || 'scissors').trim() || 'scissors',
                desc: String(item.desc || '').trim()
              };
            })
        : clone(fallback.items);

      return {
        id: String((group && group.id) || fallback.id),
        title: String((group && group.title) || fallback.title).trim() || fallback.title,
        items: items
      };
    });
  }

  function sanitizeExternalHttpUrl(urlText) {
    var raw = String(urlText || '').trim();
    if (!raw) return '';
    try {
      var parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_) {
      return '';
    }
    return '';
  }

  function sanitizeMediaSrc(srcText, fallback) {
    var safeFallback = fallback || 'img/look-1.webp';
    var raw = String(srcText || '').trim();
    if (!raw) return safeFallback;
    if (raw.indexOf('..') === -1 && /^img\/[a-zA-Z0-9._/-]+$/.test(raw)) {
      return raw;
    }
    if (/^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
      return raw;
    }
    var httpUrl = sanitizeExternalHttpUrl(raw);
    return httpUrl || safeFallback;
  }

  function normalizeMaster(raw, idx) {
    var fallback = DEFAULT_DATA.masters[idx] || DEFAULT_DATA.masters[0];
    var id = String((raw && raw.id) || ('master-' + (idx + 1)))
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-');
    if (!id) id = 'master-' + (idx + 1);

    var numPrice = parseInt(String(raw && raw.price !== undefined ? raw.price : fallback.price).replace(/[^\d]/g, ''), 10);
    var specs = Array.isArray(raw && raw.specialties)
      ? raw.specialties.map(function (s) { return String(s).trim(); }).filter(Boolean)
      : clone(fallback.specialties);
    var skills = Array.isArray(raw && raw.skills)
      ? raw.skills.map(function (s) { return String(s).trim(); }).filter(Boolean)
      : clone(fallback.skills);

    var rawWorks = Array.isArray(raw && raw.works) ? raw.works : [];
    var works = rawWorks
      .filter(function (w) {
        return w && (String(w.src || '').trim() || String(w.title || '').trim());
      })
      .slice(0, MAX_MASTER_WORKS)
      .map(function (w, wIdx) {
        return {
          src: sanitizeMediaSrc(w.src, 'img/look-1.webp'),
          title: String(w.title || ('Работа ' + String(wIdx + 1).padStart(2, '0'))).trim(),
          desc: String(w.desc || '').trim()
        };
      });

    var name = String((raw && raw.name) || 'Новый мастер').trim();
    var category = String((raw && raw.category) !== undefined ? raw.category : 'Барбер').trim() || 'Барбер';
    var reviews = String((raw && raw.reviews) !== undefined ? raw.reviews : '').trim();
    var cardDesc = String((raw && raw.cardDesc) !== undefined ? raw.cardDesc : '').trim();
    var spec = String((raw && raw.spec) !== undefined ? raw.spec : cardDesc).trim();

    return {
      id: id,
      name: name,
      category: category,
      reviews: reviews,
      price: isFinite(numPrice) && numPrice > 0 ? numPrice : 1700,
      img: sanitizeMediaSrc(raw && raw.img, 'img/master-ivan.webp'),
      cardDesc: cardDesc || spec || 'Мужские стрижки и оформление бороды.',
      spec: spec || cardDesc || 'Мужские стрижки и оформление бороды.',
      specialties: specs,
      skills: skills.length ? skills : [category],
      note: String((raw && raw.note) !== undefined ? raw.note : ('Точный прайс на допуслуги и свободные окна к мастеру откроются при выборе «' + name + '» в YClients.')).trim(),
      works: works
    };
  }

  function normalizeLookbook(rawList) {
    if (!Array.isArray(rawList)) {
      return clone(DEFAULT_DATA.lookbook);
    }
    return rawList
      .filter(function (item) {
        return item && (String(item.src || '').trim() || String(item.caption || '').trim());
      })
      .map(function (item, idx) {
        var caption = String(item.caption || ('Работа ' + (idx + 1))).trim();
        return {
          id: String(item.id || ('look-' + (idx + 1))),
          src: sanitizeMediaSrc(item.src, 'img/look-1.webp'),
          caption: caption,
          alt: String(item.alt || (caption + ' — работа мастеров MMC Барбершоп')).trim()
        };
      });
  }

  function normalizeContacts(raw) {
    var d = DEFAULT_DATA.contacts;
    var c = raw && typeof raw === 'object' ? raw : {};
    return {
      city: String(c.city !== undefined ? c.city : d.city).trim() || d.city,
      street: String(c.street !== undefined ? c.street : d.street).trim() || d.street,
      phone: String(c.phone !== undefined ? c.phone : d.phone).trim() || d.phone,
      hoursLabel: String(c.hoursLabel !== undefined ? c.hoursLabel : d.hoursLabel).trim() || d.hoursLabel,
      hoursValue: String(c.hoursValue !== undefined ? c.hoursValue : d.hoursValue).trim() || d.hoursValue,
      heroHoursShort: String(c.heroHoursShort !== undefined ? c.heroHoursShort : d.heroHoursShort).trim() || d.heroHoursShort,
      telegramUrl: sanitizeExternalHttpUrl(c.telegramUrl !== undefined ? c.telegramUrl : d.telegramUrl),
      vkUrl: sanitizeExternalHttpUrl(c.vkUrl !== undefined ? c.vkUrl : d.vkUrl),
      maxUrl: sanitizeExternalHttpUrl(c.maxUrl !== undefined ? c.maxUrl : d.maxUrl)
    };
  }

  function normalizeInclusions(rawList) {
    if (!Array.isArray(rawList)) {
      return clone(DEFAULT_DATA.inclusions);
    }
    return rawList
      .filter(function (item) {
        return item && String(item.title || '').trim().length > 0;
      })
      .map(function (item, idx) {
        return {
          id: String(item.id || ('inc-' + (idx + 1))),
          title: String(item.title).trim(),
          desc: String(item.desc || '').trim()
        };
      });
  }

  function normalizeReviews(rawList) {
    if (!Array.isArray(rawList)) {
      return clone(DEFAULT_DATA.reviews);
    }
    return rawList
      .filter(function (item) {
        return item && String(item.text || '').trim().length > 0;
      })
      .map(function (item, idx) {
        return {
          id: String(item.id || ('rev-' + (idx + 1))),
          author: String(item.author || 'Гость барбершопа').trim() || 'Гость барбершопа',
          source: String(item.source || '2ГИС').trim() || '2ГИС',
          rating: String(item.rating || '5.0').trim() || '5.0',
          master: String(item.master || '').trim(),
          visit: String(item.visit || '').trim(),
          text: String(item.text).trim()
        };
      });
  }

  function normalizeShowcase(rawList) {
    if (!Array.isArray(rawList)) {
      return clone(DEFAULT_DATA.showcase);
    }
    return rawList
      .filter(function (item) {
        return item && String(item.title || '').trim().length > 0;
      })
      .map(function (item, idx) {
        var title = String(item.title).trim();
        return {
          id: String(item.id || ('item-' + (idx + 1))),
          kicker: String(item.kicker || 'В зале MMC').trim() || 'В зале MMC',
          title: title,
          priceLabel: String(item.priceLabel || '').trim(),
          desc: String(item.desc || '').trim(),
          src: sanitizeMediaSrc(item.src, 'img/showcase-morgans.webp'),
          alt: String(item.alt || (title + ' — MMC Барбершоп')).trim()
        };
      });
  }

  function sanitizePromoHref(hrefText) {
    var raw = String(hrefText || '').trim();
    if (!raw) return '#services';
    if (/^#[a-zA-Z0-9_-]{1,64}$/.test(raw)) {
      return raw;
    }
    var httpUrl = sanitizeExternalHttpUrl(raw);
    return httpUrl || '#services';
  }

  function normalizeTimerMinutes(rawVal) {
    var num = parseInt(String(rawVal !== undefined && rawVal !== null ? rawVal : 45), 10);
    if (!isFinite(num) || num < 5) return 45;
    if (num > 1440) return 1440;
    return num;
  }

  function normalizeTimerEndAt(rawText) {
    var raw = String(rawText || '').trim();
    if (!raw) return '';
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)) {
      var parsed = Date.parse(raw);
      return isFinite(parsed) ? raw.slice(0, 16) : '';
    }
    var ms = Date.parse(raw);
    if (!isFinite(ms)) return '';
    var d = new Date(ms);
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function resolvePromoCountdownState(promo, nowMs, visitEndsMap) {
    if (!promo || typeof promo !== 'object') return null;
    var tType = promo.timerType || 'none';
    var now = typeof nowMs === 'number' && isFinite(nowMs) ? nowMs : Date.now();
    if (tType === 'none') return null;

    if (tType === 'deadline') {
      if (!promo.timerEndAt) return null;
      var deadlineMs = Date.parse(promo.timerEndAt);
      if (!isFinite(deadlineMs)) return null;
      var diffDeadline = deadlineMs - now;
      return {
        timerType: 'deadline',
        key: 'deadline:' + String(promo.id || '') + ':' + promo.timerEndAt,
        endMs: deadlineMs,
        remainingMs: Math.max(0, diffDeadline),
        expired: diffDeadline <= 0,
        shouldPersist: false
      };
    }

    if (tType === 'visit') {
      var mins = normalizeTimerMinutes(promo.timerMinutes);
      var key = 'visit:' + String(promo.id || 'promo') + ':' + mins;
      var map = visitEndsMap && typeof visitEndsMap === 'object' ? visitEndsMap : {};
      var storedEnd = Number(map[key]);
      var shouldPersist = false;
      if (!isFinite(storedEnd) || storedEnd <= 0) {
        storedEnd = now + mins * 60000;
        shouldPersist = true;
      }
      var diffVisit = storedEnd - now;
      return {
        timerType: 'visit',
        key: key,
        endMs: storedEnd,
        remainingMs: Math.max(0, diffVisit),
        expired: diffVisit <= 0,
        shouldPersist: shouldPersist
      };
    }

    return null;
  }

  function formatPromoCountdown(remainingMs) {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var safeMs = Math.max(0, Number(remainingMs) || 0);
    if (safeMs <= 0) {
      return { compact: '00:00', full: '00:00' };
    }
    var totalSec = Math.ceil(safeMs / 1000);
    var days = Math.floor(totalSec / 86400);
    if (days >= 1) {
      var dHours = Math.floor((totalSec % 86400) / 3600);
      var dMins = Math.floor((totalSec % 3600) / 60);
      return {
        compact: days + 'д ' + pad(dHours) + 'ч',
        full: days + ' дн · ' + pad(dHours) + ':' + pad(dMins)
      };
    }
    var hours = Math.floor(totalSec / 3600);
    var mins = Math.floor((totalSec % 3600) / 60);
    var secs = totalSec % 60;
    if (hours >= 1) {
      var hStr = pad(hours) + ':' + pad(mins) + ':' + pad(secs);
      return { compact: hStr, full: hStr };
    }
    var mStr = pad(mins) + ':' + pad(secs);
    return { compact: mStr, full: mStr };
  }

  function normalizePromos(rawPromos) {
    var fallback = DEFAULT_DATA.promos;
    var validModes = PROMO_DISPLAY_MODES.map(function (m) { return m.value; });
    var validTimerTypes = PROMO_TIMER_TYPES.map(function (t) { return t.value; });
    var validExpireModes = PROMO_EXPIRY_BEHAVIORS.map(function (e) { return e.value; });
    if (!rawPromos || typeof rawPromos !== 'object') {
      return clone(fallback);
    }
    var legacyMode = typeof rawPromos.displayMode === 'string' && validModes.indexOf(rawPromos.displayMode.trim()) !== -1
      ? rawPromos.displayMode.trim()
      : 'always';
    var rawItems = Array.isArray(rawPromos.items) ? rawPromos.items : fallback.items;
    var items = rawItems
      .filter(function (item) {
        return item && String(item.title || '').trim().length > 0;
      })
      .map(function (item, idx) {
        var rawItemMode = typeof item.displayMode === 'string' ? item.displayMode.trim() : '';
        var itemMode = validModes.indexOf(rawItemMode) !== -1 ? rawItemMode : legacyMode;
        var isActive = item.active !== false && itemMode !== 'off';
        var tType = String(item.timerType || 'none').trim();
        if (validTimerTypes.indexOf(tType) === -1) tType = 'none';
        var onExpire = String(item.onExpire || 'hide').trim();
        if (validExpireModes.indexOf(onExpire) === -1) onExpire = 'hide';
        return {
          id: String(item.id || ('promo-' + (idx + 1))).trim() || ('promo-' + (idx + 1)),
          active: isActive,
          displayMode: itemMode,
          kicker: String(item.kicker !== undefined ? item.kicker : 'Акция').trim() || 'Акция',
          title: String(item.title).trim(),
          details: String(item.details || '').trim(),
          validUntil: String(item.validUntil || '').trim(),
          ctaText: String(item.ctaText !== undefined ? item.ctaText : 'Подробнее').trim() || 'Подробнее',
          ctaHref: sanitizePromoHref(item.ctaHref),
          timerType: tType,
          timerMinutes: normalizeTimerMinutes(item.timerMinutes),
          timerEndAt: normalizeTimerEndAt(item.timerEndAt),
          onExpire: onExpire
        };
      });

    return {
      items: items
    };
  }

  function normalizeData(raw) {
    if (!raw || typeof raw !== 'object') {
      return getDefaultData();
    }
    var defaults = getDefaultData();
    var mastersList = Array.isArray(raw.masters)
      ? raw.masters.map(normalizeMaster)
      : defaults.masters;

    return {
      version: 1,
      services: {
        left: normalizeServiceGroupList(raw.services && raw.services.left, defaults.services.left),
        right: normalizeServiceGroupList(raw.services && raw.services.right, defaults.services.right)
      },
      masters: mastersList,
      lookbook: normalizeLookbook(raw.lookbook),
      contacts: normalizeContacts(raw.contacts),
      inclusions: normalizeInclusions(raw.inclusions),
      reviews: normalizeReviews(raw.reviews),
      showcase: normalizeShowcase(raw.showcase),
      promos: normalizePromos(raw.promos)
    };
  }

  function resolveStorage(customStorage) {
    if (customStorage) return customStorage;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  function loadData(customStorage) {
    var storage = resolveStorage(customStorage);
    if (!storage) return getDefaultData();
    try {
      var rawText = storage.getItem(STORAGE_KEY);
      if (!rawText) return getDefaultData();
      var parsed = JSON.parse(rawText);
      return normalizeData(parsed);
    } catch (_) {
      return getDefaultData();
    }
  }

  function saveData(data, customStorage) {
    var normalized = normalizeData(data);
    var storage = resolveStorage(customStorage);
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    }
    return normalized;
  }

  function resetData(customStorage) {
    var defaults = getDefaultData();
    var storage = resolveStorage(customStorage);
    if (storage) {
      storage.removeItem(STORAGE_KEY);
    }
    return defaults;
  }

  function exportJson(data) {
    return JSON.stringify(normalizeData(data), null, 2);
  }

  function parseImportedJson(jsonText) {
    var parsed;
    try {
      parsed = JSON.parse(String(jsonText || ''));
    } catch (_) {
      throw new Error('Некорректный JSON-файл: проверьте синтаксис.');
    }
    if (!parsed || typeof parsed !== 'object' || (!parsed.masters && !parsed.services && !parsed.contacts && !parsed.lookbook && !parsed.reviews && !parsed.showcase && !parsed.promos)) {
      throw new Error('Файл не содержит данных сайта MMC БАРБЕРШОП.');
    }
    return normalizeData(parsed);
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    MAX_MASTER_WORKS: MAX_MASTER_WORKS,
    PRESET_IMAGES: PRESET_IMAGES,
    SERVICE_ICON_OPTIONS: SERVICE_ICON_OPTIONS,
    SPECIALTY_OPTIONS: SPECIALTY_OPTIONS,
    PROMO_DISPLAY_MODES: PROMO_DISPLAY_MODES,
    PROMO_TARGET_OPTIONS: PROMO_TARGET_OPTIONS,
    PROMO_TIMER_TYPES: PROMO_TIMER_TYPES,
    PROMO_EXPIRY_BEHAVIORS: PROMO_EXPIRY_BEHAVIORS,
    DEFAULT_DATA: DEFAULT_DATA,
    getDefaultData: getDefaultData,
    formatPrice: formatPrice,
    normalizePhoneHref: normalizePhoneHref,
    buildMasterRoleText: buildMasterRoleText,
    sanitizeExternalHttpUrl: sanitizeExternalHttpUrl,
    sanitizeMediaSrc: sanitizeMediaSrc,
    sanitizePromoHref: sanitizePromoHref,
    normalizeTimerMinutes: normalizeTimerMinutes,
    normalizeTimerEndAt: normalizeTimerEndAt,
    resolvePromoCountdownState: resolvePromoCountdownState,
    formatPromoCountdown: formatPromoCountdown,
    normalizeData: normalizeData,
    loadData: loadData,
    saveData: saveData,
    resetData: resetData,
    exportJson: exportJson,
    parseImportedJson: parseImportedJson
  };
});
