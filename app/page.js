import Link from "next/link";
import "./approved-landing.css";

const DEMO_EMAIL = "mailto:hello@hireandinspirebychristine.com?subject=Inspire%20Match%20ATS%20-%20Request%20a%20Demo&body=Hello%20Inspire%20Match%20Sales%2C%0A%0AWe%20would%20like%20to%20request%20a%20private%20demo.%0A%0ACompany%3A%0AContact%20name%3A%0ATeam%20size%3A%0ACountry%3A%0A%0AThank%20you.";
const SALES_EMAIL = "mailto:hello@hireandinspirebychristine.com?subject=Inspire%20Match%20ATS%20-%20Sales%20Inquiry";

const stages = [
  { label: "Applied", count: 8, names: ["Product Designer", "UX Researcher"] },
  { label: "Screening", count: 5, names: ["UI Designer", "Product Lead"] },
  { label: "Interview", count: 3, names: ["Senior Designer"] }
];

export default function HomePage() {
  return (
    <main className="im11-home">
      <header className="im11-nav">
        <Link href="/" className="im11-logo" aria-label="Inspire Match home">
          <span className="im11-mark">✦</span><span>Inspire <b>Match</b><small>HIRING INTELLIGENCE</small></span>
        </Link>
        <nav aria-label="Site navigation" className="im11-links">
          <a href="#product">Product</a><a href="#workflow">How it works</a><a href="#capabilities">Capabilities</a>
        </nav>
        <div className="im11-nav-actions"><Link href="/app/login" className="im11-signin">Client Login</Link><a className="im11-cta" href={DEMO_EMAIL}>Request a Demo <span aria-hidden="true">↗</span></a></div>
      </header>

      <div className="im11-body">
        <section className="im11-hero" id="product">
          <div className="im11-copy">
            <span className="im11-kicker"><span className="im11-kicker-dot"/> MEET YOUR HIRING OPERATING SYSTEM</span>
            <h1>Hiring moves better <em>when everything connects.</em></h1>
            <p>Meet Inspire Match — the intelligent recruitment workspace that brings your people, pipeline, interviews and decisions together. Less noise. More momentum.</p>
            <div className="im11-hero-actions">
              <a href={DEMO_EMAIL} className="im11-main-button">Book a private demo <span aria-hidden="true">→</span></a>
              <Link href="/app/login" className="im11-ghost-button">Enter your workspace <span aria-hidden="true">↗</span></Link>
            </div>
            <div className="im11-trust"><span className="im11-live-dot"/> Built for talent acquisition teams and growing organizations</div>
          </div>
          <div className="im11-preview-wrap">
            <div className="im11-preview" aria-label="Illustrative Inspire Match dashboard preview">
              <aside className="im11-preview-sidebar">
                <div className="im11-preview-brand"><span>✦</span><b>inspire match</b></div>
                <div className="im11-preview-menu-title">WORKSPACE</div>
                {["◫  Dashboard","▣  Jobs","♙  Candidates","▥  Pipeline","▤  Interviews","✧  AI Matching","▥  Reports"].map((x,i)=>
                  <div key={x} className={"im11-preview-navitem "+(i===0?"active":"")}>{x}</div>)}
                <div className="im11-preview-ai"><span>✦</span><b>Talent intelligence</b><small>All in one workspace</small></div>
              </aside>
              <div className="im11-preview-screen">
                <div className="im11-preview-toolbar"><span>Workspace / Dashboard</span><span className="im11-demo-label">PRODUCT PREVIEW</span></div>
                <div className="im11-preview-intro"><strong>Recruitment overview</strong><span>Every hire, beautifully organized.</span></div>
                <div className="im11-demo-kpis">
                  <div><small>Open roles</small><strong>12</strong><span>↗ Active hiring</span></div>
                  <div><small>Candidates</small><strong>248</strong><span>↗ Growing pool</span></div>
                  <div><small>Avg. time to hire</small><strong>21d</strong><span>Streamlined</span></div>
                  <div><small>Interviews</small><strong>05</strong><span>Scheduled</span></div>
                </div>
                <div className="im11-preview-panel">
                  <div className="im11-preview-panel-heading"><strong>Candidate pipeline</strong><span>Senior Product Designer · Example data</span></div>
                  <div className="im11-demo-board">{stages.map((stage,i)=>
                    <div key={stage.label} className="im11-demo-column">
                      <div className="im11-demo-column-name">{stage.label}<span>{stage.count}</span></div>
                      {stage.names.map((name,j)=><div className="im11-demo-person" key={name}>
                        <span className="im11-demo-dot" style={{background:["#dcd8ff","#dcf5ee","#fff0d7"][(i+j)%3]}}/>
                        <strong>{name}</strong><small>Candidate profile</small>
                        <div className="im11-demo-progress"><i style={{width:(88-i*9-j*7)+"%"}}/></div>
                      </div>)}
                    </div>)}</div>
                </div>
              </div>
            </div>
            <span className="im11-preview-caption">Illustrative interface · Real client data stays in your private workspace</span>
          </div>
        </section>

        <section className="im11-benefits" id="capabilities">
          <div className="im11-section-title"><span className="im11-kicker">ONE CONNECTED EXPERIENCE</span><h2>Everything your recruitment team needs. <em>Nothing it doesn't.</em></h2></div>
          <div className="im11-feature-grid">
            <article><span className="im11-feature-icon violet">✧</span><h3>AI talent intelligence</h3><p>Match talent to opportunities, compare profiles and turn CVs into actionable shortlists.</p></article>
            <article><span className="im11-feature-icon teal">▥</span><h3>Clear hiring workflows</h3><p>Move from new applicants to interviews and offers in one organized recruitment pipeline.</p></article>
            <article><span className="im11-feature-icon amber">◷</span><h3>Decisions, connected</h3><p>Keep your hiring team aligned with interview evaluations, approvals and reporting.</p></article>
          </div>
        </section>
        <section id="workflow" className="im11-flow">
          <div><span className="im11-kicker">THE INSPIRE MATCH WAY</span><h2>From first application <em>to final decision.</em></h2><p>Your tools and team, together in one secure, role-aware recruitment environment.</p></div>
          <div className="im11-flow-steps"><span><b>01</b> Build your pipeline</span><span><b>02</b> Discover fit with AI</span><span><b>03</b> Interview & evaluate</span><span><b>04</b> Make confident decisions</span></div>
        </section>
        <section className="im11-bottom-cta"><div><span className="im11-kicker">READY TO REIMAGINE RECRUITMENT?</span><h2>A better hiring experience starts with a conversation.</h2><p>Tell us about your hiring needs. Our team will walk you through a tailored demo.</p></div><a href={DEMO_EMAIL}>Request your private demo <span aria-hidden="true">↗</span></a></section>
      </div>
      <footer className="im11-footer"><div><strong>✦ Inspire Match</strong><small>Hire better. Inspire more.</small></div><div><a href={SALES_EMAIL}>Contact Sales</a><Link href="/app/login">Client Login</Link><a href="https://hireandinspirebychristine.com/" target="_blank" rel="noopener noreferrer">Hire & Inspire</a></div><span>© {new Date().getFullYear()} Hire & Inspire by Christine</span></footer>
    </main>
  );
}
