import type { UIFieldServerComponent } from "payload";
import { InsidePagesMaker } from "./inside-pages-maker";

// The product's "Make pages" tool (3D book group): only for a signed-in staff member; the uploads and the product write it
// makes go through the REST API with that member's own session, so collection access still decides.
export const InsidePagesMakerField: UIFieldServerComponent = ({ req }) => (req.user ? <InsidePagesMaker /> : null);
