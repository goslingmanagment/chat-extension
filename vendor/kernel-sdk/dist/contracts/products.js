/**
 * The agency's products a person crosses between with the switcher at the top of a product's frame (products plan
 * §2.1): Hub (the owner's place, `hub.`), Workboard (the chat team's, `workboard.…/workboard/`), ContentOps, and the
 * owner's two outside tools. `auth/me` names the ones this person has; the frames draw the list from it.
 */
export const PRODUCTS = ["hub", "workboard", "contentops", "tasks", "monitor"];
/**
 * The products of a person, in the switcher's order (products plan §2.1–2.2, decided for the owner):
 * - the owner: all of them;
 * - a content manager's login (`content_manager`): ContentOps alone — it has no console and no Workboard
 *   (content-manager-operations.ts), so no switcher is drawn for it;
 * - a person of the content manager's role on another login, or one who leads customs: Workboard and ContentOps;
 * - a team lead, a chatter: Workboard alone. A team lead has no Hub.
 */
export function productsOf(asker) {
    if (asker.role === "content_manager")
        return ["contentops"];
    if (asker.role === "owner")
        return [...PRODUCTS];
    if (asker.personRole === "content_manager" || asker.leadsCustoms === true)
        return ["workboard", "contentops"];
    return ["workboard"];
}
