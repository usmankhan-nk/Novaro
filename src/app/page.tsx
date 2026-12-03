import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import HomePageContent from '@/components/home/HomePageContent';

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <HomePageContent />
      </main>
      <Footer />
    </>
  );
}
