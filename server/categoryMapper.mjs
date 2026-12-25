function normalize(value) {
  return typeof value === 'string' ? value.toLowerCase() : '';
}

/**
 * Derives filter categories ONLY when directly supported by Google Places fields
 * (types, primaryTypeDisplayName, displayName, or servesVegetarianFood).
 * Never guesses vegetarian/non-vegetarian status.
 */
export function deriveSupportedCategories(place) {
  const categories = new Set();
  const types = Array.isArray(place.types) ? place.types.map(normalize) : [];
  const typeSet = new Set(types);
  const name = normalize(place.displayName?.text);
  const primaryLabel = normalize(place.primaryTypeDisplayName?.text);
  const combinedText = `${name} ${primaryLabel}`.trim();

  if (/\bbiryani\b|\bbiriyani\b|\bhyderabadi\b/.test(combinedText)) {
    categories.add('Biryani');
  }

  if (/\bandhra\b|\btelugu\b|\bkonaseema\b|\bgodavari\b/.test(combinedText)) {
    categories.add('Andhra');
  }

  if (
    typeSet.has('south_indian_restaurant') ||
    /\bsouth indian\b|\btiffin\b|\bdosa\b|\bidli\b|\budupi\b|\bpesarattu\b/.test(combinedText)
  ) {
    categories.add('South Indian');
  }

  if (
    typeSet.has('vegetarian_restaurant') ||
    typeSet.has('vegan_restaurant') ||
    place.servesVegetarianFood === true ||
    /\bpure veg\b|\bvegetarian\b|\bveg meals\b/.test(combinedText)
  ) {
    categories.add('Vegetarian');
  }

  // Only tag Non-Vegetarian when explicitly stated by Google Places data or name.
  if (
    typeSet.has('seafood_restaurant') ||
    typeSet.has('barbecue_restaurant') ||
    /\bnon[\s-]?veg\b|\bchicken\b|\bmutton\b|\bseafood\b|\bfish\b|\bprawn\b|\bkabab\b|\bkebab\b|\bmandi\b|\bmeat\b/.test(
      combinedText,
    )
  ) {
    categories.add('Non-Vegetarian');
  }

  if (
    typeSet.has('chinese_restaurant') ||
    /\bchinese\b|\bnoodles\b|\bwok\b|\bmanchurian\b|\bmomos\b|\bindo[\s-]?chinese\b/.test(
      combinedText,
    )
  ) {
    categories.add('Chinese');
  }

  if (
    typeSet.has('fast_food_restaurant') ||
    typeSet.has('hamburger_restaurant') ||
    typeSet.has('pizza_restaurant') ||
    typeSet.has('sandwich_shop') ||
    /\bfast food\b|\bburger\b|\bpizza\b|\bshawarma\b|\brolls\b|\bsnacks\b|\bquick bite\b/.test(
      combinedText,
    )
  ) {
    categories.add('Fast Food');
  }

  if (
    typeSet.has('cafe') ||
    typeSet.has('coffee_shop') ||
    typeSet.has('bakery') ||
    typeSet.has('tea_house') ||
    typeSet.has('dessert_shop') ||
    typeSet.has('ice_cream_shop') ||
    /\bcafe\b|\bcoffee\b|\bbakery\b|\bbakers\b|\btea\b|\bbrew\b|\bpatisserie\b/.test(combinedText)
  ) {
    categories.add('Cafes');
  }

  return Array.from(categories);
}

/**
 * Reports vegetarian status strictly from Google Places metadata without guessing.
 */
export function deriveVegetarianStatus(place) {
  const types = Array.isArray(place.types) ? place.types.map(normalize) : [];
  const name = normalize(place.displayName?.text);

  if (
    types.includes('vegetarian_restaurant') ||
    types.includes('vegan_restaurant') ||
    /\bpure veg\b|\b100%\s*veg\b/.test(name)
  ) {
    return 'vegetarian-only';
  }

  if (place.servesVegetarianFood === true) {
    return 'serves-vegetarian';
  }

  return 'unknown';
}
