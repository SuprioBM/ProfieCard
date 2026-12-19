import Image from 'next/image';
import portrait from '../pp.jpeg';
import ThemeToggle from './ThemeToggle';
import ProfilePanel from './ProfilePanel';
import Details from './Details';

export default function ProfilePage() {
  return (
    <ProfilePanel details={<Details />} links={<ProfileLinks />}>
      <ThemeToggle />
      <header>
        <div className="hero">
          <Image src={portrait} alt="" unoptimized loading="eager" />
        </div>
        <h1 id="name">Suprio Biswas Mugdha</h1>
        <p>Full-Stack Software Engineer</p>
      </header>
      <section aria-labelledby="skills">
        <h2 id="skills">Technical skills</h2>
        <ul>
          <li>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>
            </svg>
            <div><h3>Frontend Development</h3><p>React.js, Next.js, Tailwind CSS</p></div>
          </li>
          <li>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="18" height="7" rx="2"/>
              <rect x="3" y="14" width="18" height="7" rx="2"/>
              <path d="M7 6.5h.1M7 17.5h.1"/>
            </svg>
            <div><h3>Backend Development</h3><p>Node.js, Express.js, REST APIs</p></div>
          </li>
          <li>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <ellipse cx="12" cy="5" rx="8" ry="3"/>
              <path d="M4 5v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0"/>
            </svg>
            <div><h3>Database Management</h3><p>PostgreSQL, MongoDB, Supabase</p></div>
          </li>
        </ul>
      </section>
    </ProfilePanel>
  );
}

function ProfileLinks() {
  return (
    <>
      <a className="primary" href="https://supriobiswas.me">
        Portfolio
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 18 18 6M7 6h11v11"/>
        </svg>
      </a>
      <a href="https://github.com/SuprioBM">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .5a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.41-4.04-1.41-.54-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.81 1.1.81 2.22v3.3c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z"/>
        </svg>
        GitHub
      </a>
    </>
  );
}
