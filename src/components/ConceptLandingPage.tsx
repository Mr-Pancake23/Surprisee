import { AmbientMusicPlayer } from "./AmbientMusicPlayer";

export function ConceptLandingPage() {
  return (
    <div className="concept-page">
      <header className="concept-header">
        <a aria-label="Return to the Athenaeum" className="concept-mark" href="/">
          <span>MERIDIAN</span><small>NIGHT SOCIETY · EST. 2089</small>
        </a>
        <nav aria-label="Concept page">
          <a href="#journey">The journey</a>
          <a href="#field-notes">Field notes</a>
          <a className="concept-nav-cta" href="#reserve">Find your orbit <span aria-hidden="true">↗</span></a>
        </nav>
      </header>

      <main>
        <section aria-labelledby="concept-title" className="concept-hero" id="top">
          <div className="concept-hero__grid" />
          <div className="concept-hero__copy">
            <p className="concept-kicker"><span /> FIELD JOURNAL 01 <span>·</span> 41° 24′ N / 02° 10′ E</p>
            <h1 id="concept-title">The night has <em>a longitude.</em></h1>
            <p className="concept-lede">A guided passage beyond the city glow. Find your place beneath the old constellations, with a new perspective on the distance between us and everything else.</p>
            <div className="concept-hero__actions">
              <a className="concept-button" href="#journey">Trace the passage <span aria-hidden="true">↗</span></a>
              <span className="concept-note">SMALL GROUPS · OPEN SKIES · NO SIGNAL REQUIRED</span>
            </div>
          </div>
          <div aria-hidden="true" className="concept-orbit">
            <div className="concept-orbit__halo" />
            <div className="concept-orbit__planet">
              <img alt="" src="/images/photo-1506905925346-21bda4d32df4.jpg" />
            </div>
            <div className="concept-orbit__ring concept-orbit__ring--one" />
            <div className="concept-orbit__ring concept-orbit__ring--two" />
            <span className="concept-orbit__satellite" />
            <span className="concept-orbit__caption">YOUR SKY, RE-MAPPED</span>
          </div>
          <div className="concept-hero__index"><span>01 / 04</span><span>THE MERIDIAN EXPEDITION</span></div>
        </section>

        <section aria-label="Expedition highlights" className="concept-metrics">
          <div><strong>04</strong><span>HOURS OFF-GRID</span></div>
          <div><strong>12</strong><span>SEATS PER PASSAGE</span></div>
          <div><strong>01</strong><span>UNMAPPED NIGHT</span></div>
          <p>THE SKY IS NOT A DISTANCE.<br />IT IS AN INVITATION.</p>
        </section>

        <section aria-labelledby="journey-title" className="concept-journey" id="journey">
          <div className="concept-section-heading">
            <p className="concept-kicker">02 <span>·</span> THE PASSAGE</p>
            <h2 id="journey-title">Leave the familiar.<br /><em>Keep the wonder.</em></h2>
            <p>Every expedition is a small act of looking up. We take care of the route; you bring your sense of scale.</p>
          </div>
          <div className="concept-steps">
            <article>
              <span className="concept-step-number">A / DEPART</span>
              <div aria-hidden="true" className="concept-step-symbol">↗</div>
              <h3>Meet at blue hour.</h3>
              <p>A quiet transfer carries the group beyond the last light on the map.</p>
            </article>
            <article>
              <span className="concept-step-number">B / ORIENT</span>
              <div aria-hidden="true" className="concept-step-symbol">⌖</div>
              <h3>Learn the dark.</h3>
              <p>Our field guide tunes the instruments, then gives your eyes time to adjust.</p>
            </article>
            <article>
              <span className="concept-step-number">C / RETURN</span>
              <div aria-hidden="true" className="concept-step-symbol">✳</div>
              <h3>Bring back a new map.</h3>
              <p>Leave with a hand-plotted sky chart and a little more room to wonder.</p>
            </article>
          </div>
        </section>

        <section aria-labelledby="field-notes-title" className="concept-field" id="field-notes">
          <div className="concept-field__image">
            <img alt="A mountain range above the clouds at the edge of night" loading="lazy" src="/images/photo-1464822759023-fed622ff2c3b.jpg" />
            <span>FIELD NOTE 07 — THE QUIET BETWEEN SIGNALS</span>
          </div>
          <div className="concept-field__copy">
            <p className="concept-kicker">03 <span>·</span> A DIFFERENT KIND OF DISTANCE</p>
            <h2>Nothing to refresh.<br /><em>Nowhere else to be.</em></h2>
            <p>Meridian is a small observatory for the curious: thoughtful guides, precise instruments, warm layers, and the rare luxury of an unhurried night.</p>
            <a className="concept-text-link" href="#reserve">Read the expedition notes <span aria-hidden="true">→</span></a>
          </div>
        </section>

        <section aria-labelledby="reserve-title" className="concept-reserve" id="reserve">
          <p className="concept-kicker">04 <span>·</span> YOUR PLACE IN THE DARK</p>
          <h2 id="reserve-title">Take the long way <em>to wonder.</em></h2>
          <p>Field sessions are imagined for twelve travelers and one very wide sky.</p>
          <a className="concept-button" href="/">Return to the Athenaeum <span aria-hidden="true">↗</span></a>
        </section>
      </main>

      <footer className="concept-footer">
        <a className="concept-mark" href="/">MERIDIAN <small>AN ALTERNATE ATHENAEUM CONCEPT</small></a>
        <span>NOCTURNAL TRAVEL · A THOUGHTFUL DISTANCE</span>
        <a href="/">Back to the library</a>
      </footer>
      <AmbientMusicPlayer />
    </div>
  );
}
