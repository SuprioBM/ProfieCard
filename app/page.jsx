import { profile } from './profile';
import Image from 'next/image';
import portrait from '../pp.jpeg';
import ThemeToggle from './ThemeToggle';
import ProfilePanel from './ProfilePanel';
import Details from './Details';
import Skills from './Skills';
import PortfolioLink from './PortfolioLink';

export default function ProfilePage() {
  return (
    <ProfilePanel details={<Details />} links={<PortfolioLink />}>
      <ThemeToggle />
      <header>
        <div className="hero">
          <Image src={portrait} alt="" unoptimized loading="eager" />
        </div>
        <h1 id="name">{profile.name}</h1>
        <p>{profile.role}</p>
      </header>
      <Skills />
    </ProfilePanel>
  );
}
