function About() {
  return (
    <section className="page">
      <h1 className="page__title">About Us</h1>
      <p className="page__lead">
        Naya College trains the next generation of tech professionals through
        practical, project-based learning.
      </p>

      <div className="cards">
        <article className="card">
          <h3>Our mission</h3>
          <p>
            To give every student the skills and confidence to succeed in the
            tech industry.
          </p>
        </article>
        <article className="card">
          <h3>Our approach</h3>
          <p>
            Small classes, real-world projects and close support from
            experienced lecturers.
          </p>
        </article>
        <article className="card">
          <h3>Our community</h3>
          <p>
            Thousands of graduates working in leading companies across the
            industry.
          </p>
        </article>
      </div>
    </section>
  )
}

export default About
