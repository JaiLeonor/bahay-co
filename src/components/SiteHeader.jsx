export default function SiteHeader() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <p className="concept-bar">
        Concept site: Bahay & Co. is a made-up agency and these listings are samples. Designed and built by <a href="https://github.com/JaiLeonor">Jairus Leonor</a>.
      </p>

      <header className="site-head">
        <a className="logo" href="#top">Bahay & Co.</a>
        <nav aria-label="Main">
          <ul className="nav">
            {/* data-deal: HomeFinder sets the Buy/Rent filter when these are clicked */}
            <li><a href="#homes" data-deal="buy">Buy</a></li>
            <li><a href="#homes" data-deal="rent">Rent</a></li>
            <li><a href="#sell">Sell with us</a></li>
            <li><a href="#agents">Agents</a></li>
          </ul>
        </nav>
        <a className="btn btn-small" href="#sell">List a property</a>
      </header>
    </>
  )
}
