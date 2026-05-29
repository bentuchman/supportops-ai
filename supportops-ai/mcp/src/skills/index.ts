export { triageSkillDefinition, handleTriageSkill } from "./triage.js";
export { kbGapSkillDefinition, handleKBGapSkill } from "./kb-gap.js";
export { pmBriefSkillDefinition, handlePMBriefSkill } from "./pm-brief.js";

import { triageSkillDefinition } from "./triage.js";
import { kbGapSkillDefinition } from "./kb-gap.js";
import { pmBriefSkillDefinition } from "./pm-brief.js";

export const ALL_SKILLS = [triageSkillDefinition, kbGapSkillDefinition, pmBriefSkillDefinition];
