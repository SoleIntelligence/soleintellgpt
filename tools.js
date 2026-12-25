// Sole Intelligence tool registry.
//
// Every card in the "Tools" section of index.html is built from this list,
// so adding a new app is one entry here. Order = order on the page.
//
// Fields
//   name        Tool name (required)
//   tagline     One line under the name (required)
//   description Two or three sentences (required)
//   url         Where "Open" goes. Relative path for apps hosted in this
//               folder (e.g. "tools/my-app/index.html"), or a full https URL.
//   status      "live" | "beta" | "soon"   (soon = no link, shows "In the lab")
//   audience    Who it is for, short ("Residents · Attendings")
//   image       Optional preview image path
//   points      Optional list of 2–4 short facts shown as chips
//   featured    true = the large card at the top of the section (use on one)

window.SI_TOOLS = [
  {
    name: "CodeWire",
    tagline: "Learn the reasoning behind the code.",
    description:
      "A source-linked podiatry coding course and diagnosis lookup. Work through lessons and cases, check office MDM and global periods, and search every FY 2027 ICD-10-CM description on your phone, offline.",
    url: "tools/codewire/index.html",
    status: "live",
    audience: "Residents · Early-career DPMs",
    image: "assets/images/tools/codewire-preview.jpg",
    points: ["24 practice cases", "74,879 ICD-10-CM codes", "MDM + global-period tools", "Installs on iPhone"],
    featured: true,
    layout: "phone"
  },
  {
    name: "Night Rounds",
    tagline: "AI for residents, one room at a time.",
    description:
      "Ten short, interactive lessons on using AI in residency, whatever your specialty. Pick a room in the hospital, learn one workflow, and leave with a prompt for your next shift.",
    url: "night-rounds",
    status: "live",
    audience: "Residents · Any specialty",
    image: "assets/images/tools/night-rounds.webp",
    points: ["10 short lessons", "Prompts you can copy", "Progress saved on your device"]
  },
  {
    name: "Board Study System",
    tagline: "Turn your notes into a study engine.",
    description:
      "A step-by-step build for an AI board study workflow you own, from question banks to spaced review.",
    url: "AI-Board-Study.html",
    status: "live",
    audience: "Residents",
    image: "assets/thumbnails/AI-Board-Study.webp"
  },
  {
    name: "Next in the lab",
    tagline: "More tools are on the way.",
    description:
      "New apps for clinic, the OR and the business side of practice land here first as they are built.",
    status: "soon",
    audience: "Coming soon"
  }
];
