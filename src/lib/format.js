export const peso = (n) => '₱' + n.toLocaleString('en-PH')

export const priceText = (home) => (home.deal === 'rent' ? `${peso(home.price)} / mo` : peso(home.price))

export const factsText = (home) => `${home.beds} bed · ${home.baths} bath · ${home.area} m² · ${home.town}`
