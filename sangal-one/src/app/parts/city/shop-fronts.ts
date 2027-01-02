// Shop fronts of the whole city, see world/building-kit/shop-front/
import { ShopFrontBuilder } from '../../../world/building-kit/shop-front/shop-front-builder';
import { parts } from '../parts';

export let shopFrontBuilder: ShopFrontBuilder;

export function setup(): void {
  shopFrontBuilder = new ShopFrontBuilder(parts.facades.cityKit);
}
