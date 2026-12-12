// The designs a profile can use. Content is shared; `profile.template` only picks the renderer.
export const PROFILE_TEMPLATES = [
  {
    id: "modern",
    name: "Modern Professional",
    description: "Clean, minimal layout with card sections, a timeline and a contact sidebar.",
  },
  {
    id: "executive",
    name: "Executive Professional",
    description: "Premium document-style layout with a dark header, serif headings and structured sections.",
  },
];

export const templateOf = (profile) =>
  PROFILE_TEMPLATES.some((t) => t.id === profile?.template) ? profile.template : "modern";
