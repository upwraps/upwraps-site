/* =========================================================
   upwraps — site content
   Everything on the page comes from this file.
   To add something, copy a block and change the text.
   ========================================================= */

window.SITE = {
  name: "upwraps",
  quote: ["I make things for fun", "and put them all in one place"],

  socials: {
    github: "https://github.com/upwraps",
    discord: "https://discord.gg/3rareRRDMd",  // server invite
    tiktok: "https://www.tiktok.com/@zvtwuser",
  },

  /* Featured projects: each one gets its own full-screen stop on the tour, in this order.
     accent : colour of its button and glow
     domain : text on the button (where it links)
     tags   : languages / tools (shown as little badges)
     visual : which 3D model to show: block, endfeather, chess, calc, tern, island, ide, skyline, phones
     page   : folder names to look for on this site. The first one that exists gets the upwraps.pages.dev button
     io     : its name on upwraps.github.io, if it has a page there
     repo   : its GitHub address
     more   : extra buttons, like a download
     The buttons themselves are made at the bottom of this file. */
  projects: [
    {
      name: "Tern",
      short: "Private desktop browser with vertical tabs and blocking",
      desc: "A lean, private desktop browser for Windows, macOS and Linux. Vertical tabs, workspaces and split view, with ad, tracker and malware blocking, HTTPS-only mode and a proxy tunnel built in.",
      accent: "#a78bfa",
      tags: ["JS", "HTML", "CSS"],
      visual: "tern",
      page: ["tern","tern-browser"],
      io: "tern-browser",
      repo: "https://github.com/upwraps/tern-browser",
    },
    {
      name: "Nimbus Studio",
      short: "A full IDE in the browser, with live preview",
      desc: "A full IDE that runs entirely in your browser. Monaco editor, live preview with live reload, a console, an error list, project templates and local folders, with no backend and nothing to install.",
      accent: "#3b82f6",
      tags: ["TS", "CSS"],
      visual: "ide",
      page: ["nimbus-studio","nimbus"],
      io: "nimbus-studio",
      repo: "https://github.com/upwraps/nimbus-studio",
    },
    {
      name: "Metro Atlas",
      short: "Rank 51 metros by skyline, hotels and votes",
      desc: "An explorer for the Metropolitan Prestige Index. Re-weight the ranking, compare 51 metros, and browse 5,158 skyscrapers, 638 hotels and community votes.",
      accent: "#7ba7e1",
      tags: ["JS", "HTML", "CSS"],
      visual: "skyline",
      io: "metro-atlas",
      repo: "https://github.com/upwraps/metro-atlas",
      ioOnly: true, /* its github.io page, plus a way into Little City */
      more: [{ label: "Build a metro in Little City", url: "/upwraps-site/sites/little-city/?size=metropolis" }],
    },
    {
      name: "up's ai",
      short: "Use Discord as your own bot, in a fast Windows app",
      desc: "Use Discord as your own bot, in a fast Windows app drawn on the GPU with no browser inside. Servers, DMs, threads, settings and moderation all go through the bot's normal token, so there's no self-botting. A Claude panel can read and act through the bot and keeps your todos, bugs and ideas.",
      accent: "#e8559b",
      tags: ["Rust", "JS"],
      visual: "upai",
      page: ["up-ai"],
      repo: "https://github.com/upwraps/up-ai",
    },
    {
      name: "Drift & Veyra",
      short: "Change your phone's location, iPhone and Android",
      desc: "Location spoofers for both phones. Drift changes your iPhone's GPS on the iPhone itself, with no jailbreak, cable or subscription. Veyra does the same on Android. Pick a place and your phone reports it as your location.",
      accent: "#22d3ee",
      tags: ["Swift", "Kotlin"],
      visual: "phones",
      parts: [
        { name: "Drift", page: ["drift"], repo: "https://github.com/upwraps/drift", accent: "#22d3ee" },
        { name: "Veyra", page: ["veyra"], repo: "https://github.com/upwraps/Veyra", accent: "#34d399" },
      ],
    },
    {
      name: "Rooq+",
      short: "Free chess with human-like bots and unlimited reviews",
      desc: "A free chess site with bots that play like real people at each level, game reviews with no daily limit, puzzles, lessons, an opening library and online games. No ads and no paid tier. My copy of Rooq (GPL-3.0) that builds on Windows and macOS, runs its scripts in any shell and checks every push in CI.",
      accent: "#e8c07a",
      tags: ["TypeScript", "Svelte"],
      visual: "chess",
      page: ["rooq-plus","rooq"],
      repo: "https://github.com/upwraps/rooq-plus",
      more: [{ label: "Download source", url: "rooq-plus/download" }],
    },
    {
      name: "Dihrill",
      short: "Mining mod for Horizon that follows ore veins",
      desc: "My Minecraft mod for Horizon, the Rust edition. It follows ore veins, digs tunnels and vertical shafts, and checks the terrain before it breaks anything.",
      accent: "#8950c7",
      tags: ["Rust", "Python"],
      visual: "block",
      page: ["dihrill"],
      repo: "https://github.com/upwraps/dihrill",
      more: [{ label: "Download v0.9.4", url: "https://github.com/upwraps/dihrill/releases/latest" }],
    },
    {
      name: "Endfeather",
      short: "Light Discord client for Windows that barely uses RAM",
      desc: "A light Discord client for Windows, built on Feathercord with the Endcord mod inside. It runs on the WebView2 that ships with Windows instead of bundling Chromium, so it uses very little RAM, and it parks in the tray, blocks telemetry and loads Endcord's plugins and themes.",
      accent: "#c084fc",
      tags: ["C#"],
      visual: "endfeather",
      page: ["endfeather"],
      io: "Endfeather",
      repo: "https://github.com/upwraps/Endfeather",
    },
    {
      name: "TI-84 Evo AI",
      short: "Offline AI helper on the TI-84 Evo",
      desc: "An offline AI helper that runs on the TI-84 Evo itself, in its Python app. It solves equations, takes derivatives and integrals, converts units, does statistics and explains about 50 school topics. Fan project, not affiliated with Texas Instruments.",
      accent: "#38bdf8",
      tags: ["Python"],
      visual: "calc",
      page: ["ti84-evo-ai","ti84","ti-84-evo-ai","ti84-evo"],
      repo: "https://github.com/upwraps/ti84-evo-ai",
    },
    {
      name: "Stratus",
      short: "Block-building in the browser on WebGPU",
      desc: "A block-building game you play in your browser, on WebGPU. A reskinned fork of Web Horizon, the Rust rewrite of Minecraft: Java Edition, with a new sky-and-clouds look and one-step Cloudflare deploys.",
      accent: "#7dd3fc",
      tags: ["Rust"],
      visual: "island",
      page: ["stratus"],
      repo: "https://github.com/upwraps/stratus",
    },
    {
      name: "Headroom",
      short: "How fast a block world could run on your PC",
      desc: "How fast could a block world run on your PC? Pick from 45 CPUs, 43 graphics cards, 11 memory kits and 6 drives, see every limit drawn to scale, compare 22 ready-made machines, then run a live test in your own browser.",
      accent: "#ff9a3c",
      tags: ["JS", "HTML", "CSS"],
      links: [{ label: "upwraps.pages.dev/headroom", url: "/upwraps-site/headroom/", accent: "#ff9a3c" }],
    },
    {
      name: "Margin",
      short: "A whiteboard that sets and marks maths questions",
      desc: "A whiteboard with an examiner beside it. It sets questions on 19 topics from GCSE to Further Maths, marks your answer and shows the full working. Connect your own AI and it reads your handwriting too.",
      accent: "#8b7cff",
      tags: ["JS", "HTML", "CSS"],
      links: [{ label: "upwraps.pages.dev/margin", url: "/upwraps-site/margin/", accent: "#8b7cff" }],
    },
  ],

  /* Music: plays your Spotify playlist through Spotify's official embed.
     Logged-in Spotify listeners hear full songs, everyone else 30-second previews.
     To refresh the list after changing the playlist, re-run the track grab (see README). */
  spotify: {
    playlist: "7kop3zVY3718pIRAOdxDfS",
    name: "IIIIIIIIII",
    cover: "https://mosaic.scdn.co/300/ab67616d00001e02048e875c502e2dfb66272b46ab67616d00001e022153efd5bb48da4f6bb7ebd9ab67616d00001e028c561e314c1fb78a3bc76966ab67616d00001e028d1cafa14ac16d82cc3f2fec",
    tracks: [
      ["1pMwWvj3xdEXvwAs5QCHVr", "Got This Feeling", "Preece", 215081],
      ["2kKMxha1iB9SSosC7S3AXF", "Paradise", "dentist", 123025],
      ["2XgmEj6cHDFUUgT2W4xWAQ", "Anything", "CH@NC3", 210687],
      ["5agJADhI9Sl0iD3MCnpmuA", "Yearning", "TWOFACED", 221174],
      ["66ydKEoF7uofQdlA9yVsKK", "Pilsplaat", "Bonkers", 185376],
      ["7iieM1u3ptQupRKxHvGW4h", "Complicated", "Eleano", 123250],
      ["2WpRJJJzf2WM6IP0zr5aaB", "Make You Whole (Radio Edit)", "Andronicus", 212168],
      ["5zE2NfNO04DYlvdUrp4tQk", "worry - Slowed", "LONOWN, riserayss", 201908],
      ["2qGvgsRsmrB0Y7Y4MmuP1M", "We Do What We Want - Edit", "Alan Fitzpatrick", 188095],
      ["6xs1VZqxUYSOoaagU0VkuP", "157", "Bronka, Q-Rush", 175360],
      ["3bB97PIqXf7WtkKeuYuXFS", "Take My Mind", "WizTheMc, bees & honey", 171199],
      ["1JoB7CiIwTpCfM3RxdOcIJ", "ski slopes", "Lex Amarni", 119383],
      ["7MZyREIMPkgc7v5vzCGw87", "the kill 2", "Lex Amarni, 2muchmotion", 121294],
      ["5YSJgCQpuyqhOUScat3OLO", "tesla (slowed electro mix)", "Fixupboy", 154217],
      ["0q2CS3R9nwpdmC1Bqulo2R", "ON DAT BXTCH! - SLOWED - INSTRUMENTAL", "velours", 151111],
      ["1S8mpsPUr8CAnEwlgnZfBn", "Cheri, Cheri Lady - Instrumental", "Modern Talking", 214280],
      ["7yCF65vpc7sUwPjftI0iFb", "Happy Nation", "Ace of Base", 255413],
      ["0rr6cmCJpsP8DefMTiHxic", "Underground", "JAYC, Gissa", 194526],
      ["5nPbKG04fhLkIAjcPFaZq7", "I Adore You (feat. Daecolm)", "HUGEL, Topic, Arash, Daecolm", 214000],
      ["3nnStd7PMGgrN0tfmdhv3j", "Positions", "Stryv, Malachiii, Adam Port", 148000],
      ["5ITV0zqzjOYfFWpW0xBmRa", "Show Me Love", "WizTheMc, bees & honey", 176965],
      ["1Q4LKR0aa9ISDZ3UELDNeH", "False Need", "Mochakk", 214985],
      ["1BJJbSX6muJVF2AK7uH1x4", "Move", "Adam Port, Stryv, Keinemusik, Orso, Malachiii", 177598],
      ["4WKUmjoUeYkzyoEvTbiVdW", "Night , Blooming Jasmine .", "fakemink", 178868],
      ["09xhawlPUifhftf8zuie7w", "Fever", "Buckshot, fakemink", 144521],
      ["6RM6SBmaiv1ouUxh9nmQLj", "Easter Pink", "fakemink", 84846],
      ["1zi7xx7UVEFkmKfv06H8x0", "One Dance", "Drake, Wizkid, Kyla", 173986],
      ["3hy4SvAPHEELd8FljwWm3e", "Black Beatles", "yyearning, xkt_074, dreading", 144967],
      ["2ZuMOcabaMzyXPPjFoYQGe", "Palaces", "EsDeeKid, Rico Ace", 113214],
      ["5G7UJ5O48FFZYP62xvKFpP", "Blame", "Reyy", 202737],
      ["2c7HV6DzQwGGWAQYHVOBO3", "Vogue", "Fimiguerrero", 94809],
      ["6hxsXcuaPbHmIR8DsZJCyr", "TUS BESOX", "Junior H", 240000],
      ["37XPYOnM5w9rchx8oNvVyo", "Se Toca", "luhe, Norac", 155423],
      ["4ZzxVQZcZWcLjfiOA3hRH8", "CORA DE HIELO", "RØZ, Natt Calma, Mau Moctezuma", 164769],
      ["6ZHKeoIOkvmYUIfxHLtE2Z", "Siesta Freestyle", "Lewis OfMan, Alicia te quiero", 194160],
      ["3CU1qWV0h0PvWXQg71YUoo", "HOUSE OF LUX", "DannyLux", 140735],
      ["6ZaZulhGlS11aOPcUk26tI", "In The Mix - Slowed", "Mix Maniacs", 260841],
      ["2CEf2gU5ZJamLXa3NrgAvA", "Desenfocao'", "Rauw Alejandro", 170535],
      ["2lO7sDzhG2LMhSwpn8MwJB", "Needs", "Verzache", 177479],
      ["57RA3JGafJm5zRtKJiKPIm", "Are You Bored Yet? (feat. Clairo)", "Wallows, Clairo", 178000],
      ["0H8jxhMD5p4dOE15REvWak", "M.I.A.", "Feng", 65210],
      ["0XM6nL6pJPtNjwD6ytUTzm", "North Pole - Cynnmixx", "prodbyCyn", 104045],
      ["3a3dQOO19moXPeTt2PomoT", "What You Heard", "Sonder", 238242],
      ["1HoSbd5fyqWvioI154dimw", "Estaba pensandote", "Riki La H", 205170],
      ["3QVe9gr87GYcRXAkVpPVYl", "Middy Titty", "Paulie Leparik", 94668],
      ["07POri5O6Xu0aVZzlvOcpy", "I'm Not Alone - Radio Edit", "Calvin Harris", 210973],
      ["63IgbFgnPSWCQWzyH3ipAs", "You Are In My System - Club Mix", "Kerri Chandler, Dennis Quin, Troy Denari", 185742],
      ["5ZGzNhBC1sEtYtQ1b6Cy53", "no, the moon", "Teen Suicide", 152169],
      ["0aL5jEWqfIwNDB3tdzyzH4", "Cola", "CAMELPHAT, Elderbrook", 223869],
      ["1c5CllrZr45UBhWpIqM332", "Funny Thing", "Thundercat", 116630],
      ["4gYCOAmQ30lafDgZPTEOUn", "Uber EveryWhere (OG House Mix)", "MadeinTYO", 194652],
      ["4k6Uh1HXdhtusDW5y8Gbvy", "Bad Habit", "Steve Lacy", 232114],
      ["7b2caacNgQW74qGvNyVQo1", "I Love You", "Fontaines D.C.", 305800],
      ["3qgNVriCA5qW14d16ij1af", "Seasons - club mix", "Sam Austins", 203211],
      ["0f6CiqsrQyylFuerAa4ne9", "Show Me Love Coca", "Remy Did", 128284],
      ["63rbP24OzfaQCJjsHWZXnY", "Where Them Girls At (feat. Nicki Minaj & Flo Rida)", "David Guetta, Flo Rida, Nicki Minaj", 210093],
      ["0r1veUx7ezhSwTZESVYEIt", "Dreamer", "Livin' Joy", 347506],
      ["2iJuuzV8P9Yz0VSurttIV5", "Scream & Shout", "will.i.am, Britney Spears", 283400],
      ["4rHmKlFRiFzabiVO6e9w2e", "Bon Appétit", "Katy Perry, Migos", 227813],
      ["7CmuXVhbJ8AxC4FieidIqA", "Eyes Without the Face", "Charles Lake", 251506],
      ["1OpOdEg82MpJHVbSVNBeeg", "I'm just a phase", "EXOSSI", 124830],
      ["7uHpXQUXjXEZ2TvsBPdfFp", "my love is yours", "Blood Nose", 73420],
      ["6PYYVuX1khJqJ3CKPALN9O", "gosh she looks pretty", "Nato Kitch", 150993],
      ["2KufM8PiQY4i52XhRL96Fd", "Champagne Coast", "Blood Orange", 292373],
      ["1bt443XPmX5ZG5DjhMJ8Rh", "Honeypie", "JAWNY", 135581],
      ["3oNQ6NkihVzQkV5qhk2Pbe", "Something About You", "Eyedress, Dent May", 153312],
      ["6YBzCNnImdwlqoWUqVQ708", "bad habits", "Lex Amarni", 78986],
      ["77q9G0H5wnXlT9OWm1QXTc", "Blow Me", "fakemink", 130735],
      ["3J2NYvzoq3LEACpxyJv1iN", "Warm The Room", "Vales", 198095],
      ["7AJafblM4SKiMAqcLvNxVv", "Apathy", "EsDeeKid", 110106],
      ["0a56fRvRFK4lJplhlLK6E1", "Drunk In Love - Slowed & Reverb to Perfection", "remorse, Xizt, wandering fire", 96045],
      ["5ix92w61WcXAAtCimEEABx", "SOS", "yukan", 105750],
      ["2QmbPYOvWTcWyMpYPn9uJj", "paper planes", "Lex Amarni", 66602],
      ["7vPOYVRdHZzTrAyamuRkuF", "Ragebait", "fakemink", 118283],
      ["0lnyxOWmupaa5bXnBpOCuR", "be like me", "predayed", 131166],
      ["2nOTvYKyk51OSs90GvMgLW", "East Liberty", "PARTYNEXTDOOR", 172943],
      ["61iJknbAXSuBflDz3vSQ0b", "U Weren't Here I Really Miss You", "Cult Member, Mia Martina", 160194],
      ["5q0N5SaFhROG9UQiPukv9p", "Under Your Spell", "Snow Strippers", 218500],
      ["18n0voG6fG03ogJznGiyWD", "Just Your Doll", "Snow Strippers", 147234],
      ["0ThstNIYwHCqvO6Wslpphq", "It's A Dream (feat. Lil Uzi Vert)", "Snow Strippers, Lil Uzi Vert", 151232],
      ["55YmjsNXLKtk8hFZLP2DFR", "Teenage dreamer", "Feng", 143874],
      ["6kVnb86QgkVuLymQNEqkSq", "Wasted Youth", "Feng", 217879],
      ["2WKrAcuFpzxXjt3gwRqQUQ", "2 seater - house edit", "dj gummy bear", 148000],
      ["2c7z5oRcPBbqRaBY2mLWcf", "NEW DROP", "Don Toliver", 217333],
      ["4m3vLNZkFAjm30XxPXf7E3", "Eres para Mí", "Julieta Venegas, Ana Tijoux", 192760],
      ["2UREu1Y8CO4jXkbvqAtP7g", "Monster", "Skillet", 178013],
      ["4CbKVDZkYKdv69I4bCaKUq", "Hero", "Skillet", 186813],
      ["4I2ENHg65RuKifEHdD0kMu", "Alors On Danse", "Stromae, Kanye West", 214200],
      ["6zVLxS4l6KFVxIc8ZNQis4", "molly water", "halfadedd", 85024],
      ["75XoxL802pG8pNCf7SquaV", "DAYLIGHT DOOM", "MOTO BANDIT", 174732],
      ["2jfk3m8nq5IvB35s2xIs1O", "Not Gonna Die", "Skillet", 225280],
    ],
  },
  musicAccent: "#f472b6",

  /* Your other websites. Empty slots (url: "") show as "open slot". */
  // the /sites stop, right after the Everything collage
  /* {n} and the counts come from sites/build.js, so they are always right */
  /* the two flagships get the first stops after the collage */
  flagships: [
    {
      name: "Little City",
      accent: "#ffb454",
      tags: ["JS", "GLSL", "HTML"],
      more: "Start a town, a city or a metropolis on hills, lakes or coast. Then drive a sports car through it, open City Hack in upwrapOS to take over the lights, or watch a real day pass in ten seconds.",
      visual: "city",
      url: "little-city/",
      desc: "A whole seaside city in one browser tab, different every time. Fly over it, ride along with the traffic, walk its furnished top floors, or watch it go up floor by floor in real time.",
      links: [
        { label: "Visit Little City", url: "little-city/", accent: "#ffb454" },
        { label: "Play now", url: "sites/little-city/", accent: "#d4d4d8" },
        { label: "Read the guide", url: "little-city/guide/", accent: "#d4d4d8" },
        { label: "Rank real metros in Metro Atlas", url: "https://upwraps.github.io/metro-atlas/", accent: "#7ba7e1" },
      ],
    },
    {
      name: "upwrapOS",
      short: "A desktop in your browser, with every app as a window",
      tags: ["JS"],
      accent: "#38bdf8",
      visual: "os",
      url: "upwrapos/",
      desc: "A desktop that runs in your browser, with windows, files, a terminal, a web browser and all {n} of my apps. It has City Hack too, the control panel that takes over Little City.",
      links: [
        { label: "Start upwrapOS", url: "upwrapos/", accent: "#38bdf8" },
        { label: "Open City Hack", url: "upwrapos/?app=city-hack", accent: "#d4d4d8" },
      ],
    },
  ],

  siteHub: {
    name: "/upwraps-site/sites",
      short: "Free games, tools and simulations, one page each",
      tags: ["JS"],
    accent: "#a3e635",
    desc: "{n} free games, tools, simulations and sound toys that all run in your browser, with no sign-up, no ads and nothing to install. Everything has its own page you can link to, and upwrapOS runs the lot as a desktop with windows.",
    cats: [
      ["Games", "Chess, Solitaire, Tower Defence, Pool, Twisty Cube"],
      ["Chaos", "Black Hole, Fluid, Galaxy Collision, Falling Sand, Evolution"],
      ["Maths", "Grapher, Calculator, Neural Net, Logic Gates, Fractals"],
      ["Utilities", "PDF tools, Code Runner, QR codes, Photo Filters, SQL"],
      ["Sound", "World Radio, Tuner, Chiptune Maker, Voice Changer, Synth"],
    ],
    links: [
      { label: "Open /sites", url: "sites/", accent: "#a3e635" },
      { label: "Every app", url: "apps/", accent: "#facc15" },
    ],
  },

  // the Roblox games stop, right after /sites. The full page is /games/
  games: {
    name: "Games",
      short: "Two Roblox games in the making",
      tags: ["Luau"],
    accent: "#ff9d3c",
    desc: "We're making two Roblox games. Neither is out yet, but you can see both, and work a shift at the TVA desk right in your browser.",
    list: [
      { name: "Shoot For Monsters", desc: "Snipe what walks out of a haunted canyon and hatch it from an egg. 330 monsters across 10 worlds so far.", url: "games/#monsters", accent: "#b9e48a" },
      { name: "TVA", desc: "Check everyone's papers, aura and pockets. After hours, your mistakes come back. One to four players.", url: "games/#tva", accent: "#ff9d3c" },
    ],
    link: { label: "See the games", url: "games/" },
  },

  sites: [
    { name: "Little City", desc: "A whole seaside city, different every time", url: "little-city/", accent: "#ffb454" },
    { name: "upwrapOS", desc: "A desktop in your browser", url: "upwrapos/", accent: "#38bdf8" },
    { name: "upwraps/sites", desc: "Games, tools and simulations", url: "sites/", accent: "#ffffff" },
    { name: "Roblox games", desc: "Shoot For Monsters and TVA, both in the making", url: "games/", accent: "#ff9d3c" },
    { name: "All apps", desc: "Every app on one wall", url: "apps/", accent: "#facc15" },
    { name: "Jukebox", desc: "Flick through my records", url: "jukebox/", accent: "#fb5a72" },
    { name: "About", desc: "What this is and what it's built with", url: "about/", accent: "#d4d4d8" },
    { name: "Open slot", desc: "Add a site in assets/data.js", url: "", accent: "#555555" },
    { name: "Open slot", desc: "Add a site in assets/data.js", url: "", accent: "#555555" },
    { name: "Open slot", desc: "Add a site in assets/data.js", url: "", accent: "#555555" },
  ],

  /* Small grid at the bottom for old / minor stuff (a GitHub cell is added automatically) */
  older: [],
};

/* Project pages on this site. sites/build.js writes this line from the folders it finds, so a new one gets its link by itself */
SITE.pages = ["endfeather","headroom","margin","nimbus-studio","rooq-plus","stratus","tern","ti84-evo-ai"];
/* Two links each: the page here, and the GitHub repo (Metro Atlas: only its github.io page) */
(() => {
  const plain = "#d4d4d8", bare = (u) => u.replace(/^https:\/\//, "").replace(/\/$/, "");
  const both = (p, accent) => {
    const at = (p.page || []).find((n) => SITE.pages.includes(n)), L = [];
    if (at) L.push({ label: "upwraps.pages.dev/" + at, url: "/" + at + "/", accent });
    if (p.ioOnly) L.push({ label: "upwraps.github.io/" + p.io, url: "https://upwraps.github.io/" + p.io + "/", accent });
    else L.push({ label: bare(p.repo), url: p.repo, accent: at ? plain : accent });
    return L;
  };
  for (const p of SITE.projects) {
    if (p.parts) { for (const q of p.parts) q.links = both(q, q.accent); p.links = p.parts.flatMap((q) => q.links); }
    else if (p.repo) p.links = [...both(p, p.accent), ...(p.more || []).map((m) => ({ ...m, accent: plain }))];
    if (p.links) { p.link = p.links[0].url; p.domain = p.links[0].label; }
    /* anything with a page of its own is listed under Sites too */
    for (const q of p.parts || [p]) if ((q.links || p.links) && (q.ioOnly || (q.links || p.links)[0].url[0] === "/")) { const L = q.links || p.links, i = SITE.sites.findIndex((s) => !s.url), s = { name: q.name, desc: L[0].label, url: L[0].url, accent: q.accent, also: L[0].url[0] === "/" ? L[1] : null }; i < 0 ? SITE.sites.push(s) : SITE.sites.splice(i, 0, s); }
  }
})();
