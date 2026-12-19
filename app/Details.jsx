import Image from 'next/image';

import { profile, projects } from './profile';

export default function Details() {
  return (
    <>
      <p className="bio">{profile.bio}</p>
      <h3>Education</h3>
      <strong>{profile.degree}</strong>
      <p>{profile.university}</p>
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
        <a href={profile.github}>GitHub</a>
        <a href={profile.linkedin}>LinkedIn</a>
      </nav>
    </>
  );
}
