/**
 * Only a branch sells. A warehouse and a factory only hold stock (a factory also
 * makes products): pages about selling never offer one as a branch. A missing
 * kind (an older server) is a branch.
 */
export const isSelling = (b: { kind?: string | null }): boolean => (b.kind ?? "branch") === "branch";
