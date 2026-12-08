// `home` is '' on the home page, where the links jump within the page, and '/' on other pages
// (the 404 page), where they lead back to the home page's sections.
export default function SiteHeader({ home = '' }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <p className="concept-bar">
        Concept site: Bahay & Co. is a made-up agency and these listings are samples. Designed and built by <a href="https://github.com/JaiLeonor">Jairus Leonor</a>.
      </p>

      <header className="site-head">
        <a className="logo" href={home || '#top'}>Bahay & Co.</a>
        <nav aria-label="Main">
          <ul className="nav">
            {/* data-deal: HomeFinder sets the Buy/Rent filter when these are clicked */}
            <li><a href={`${home}#homes`} data-deal="buy">Buy</a></li>
            <li><a href={`${home}#homes`} data-deal="rent">Rent</a></li>
            <li><a href={`${home}#sell`}>Sell with us</a></li>
            <li><a href={`${home}#agents`}>Agents</a></li>
          </ul>
        </nav>
        <a className="btn btn-small" href={`${home}#sell`}>List a property</a>
      </header>
    </>
  )
}
