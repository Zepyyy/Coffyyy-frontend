import { LIVING_COFFEE_BACKGROUND } from "../creatures";
import type { Scene } from "../engine";
import { bloom } from "./bloom";
import { cherry } from "./cherry";
import { coffeeBranch } from "./coffee-branch";
import { dandelion } from "./dandelion";
import { koi } from "./koi";
import { moonflower } from "./moonflower";

export const SCENES: Record<string, Scene> = {
	moonflower,
	bloom,
	cherry,
	[LIVING_COFFEE_BACKGROUND]: coffeeBranch,
	dandelion,
	koi,
};
