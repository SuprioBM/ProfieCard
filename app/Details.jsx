import Image from 'next/image';

const projects = [
  { name: 'SAAJ', image: 'saaj', href: 'https://saaj.men/', description: 'Menswear and jewelry store' },
  { name: 'Educai', image: 'educai', href: 'https://educai.study/', description: 'Study abroad planning' },
];

export default function Details() {
  return (
    <>
      <p className="bio">Based in Dhaka, Bangladesh, I build web applications and automate workflows with AI.</p>
      <h3>Education</h3>
      <strong>B.Sc. in Computer Science and Engineering</strong>
      <p>BRAC University · 2022–2026</p>
      <h3>Selected projects</h3>
      <div className="projects">
        {projects.map(({ name, href, image, description }) => (
          <a key={name} href={href} className="project">
            <Image src={`/projects/${image}.jpg`} width={1280} height={780}
              unoptimized alt="" />
            <span>
              <strong>{name}
                <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 18 18 6M7 6h11v11" />
                </svg>
              </strong>
              <small>{description}</small>
            </span>
          </a>
        ))}
      </div>
      <nav aria-label="Professional profiles">
        <a href="https://github.com/SuprioBM">GitHub</a>
        <a href="https://www.linkedin.com/in/supriobiswas">LinkedIn</a>
      </nav>
    </>
  );
}
