import { ComprehensionError } from "./comprehensionErrors";
import type { ComprehensionProfile, ComprehensionSource } from "./comprehensionSource";

export class ComprehensionRegistry {
  private readonly sourcesByType: Map<string, ComprehensionSource>;
  private readonly profilesById: Map<string, ComprehensionProfile>;

  constructor(sources: ComprehensionSource[], profiles: ComprehensionProfile[]) {
    this.sourcesByType = new Map(sources.map((source) => [source.type, source]));
    this.profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  }

  source(type: string) {
    const source = this.sourcesByType.get(type);
    if (!source) throw new ComprehensionError("source_unknown");
    return source;
  }

  profile(id: string) {
    const profile = this.profilesById.get(id);
    if (!profile) throw new ComprehensionError("source_unknown");
    return profile;
  }
}
