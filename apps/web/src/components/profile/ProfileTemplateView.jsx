import { BusinessPublicProfile } from "./BusinessPublicProfile";
import { ProfessionalPublicProfile } from "./ProfessionalPublicProfile";
import { ExecutiveProfile } from "./ExecutiveProfile";
import { templateOf } from "../../lib/profileTemplates";

// Renders a profile with a template: its own, or `template` to preview another one.
export function ProfileTemplateView({ profile, contactSection = null, template }) {
  const chosen = template || templateOf(profile);
  if (chosen === "executive") return <ExecutiveProfile profile={profile} contactSection={contactSection} />;
  return profile.profileType === "professional" ? (
    <ProfessionalPublicProfile profile={profile} contactSection={contactSection} />
  ) : (
    <BusinessPublicProfile profile={profile} contactSection={contactSection} />
  );
}
