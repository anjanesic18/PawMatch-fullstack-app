import Navbar from "@/components/NavBar";
import FakeStatusBar from "@/components/fakeStatusBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#d6d3c4] sm:py-6">
      <div className="relative h-dvh w-full max-w-[402px] overflow-hidden bg-[#ebe9dd] sm:h-[874px] sm:rounded-[44px] sm:pt-[54px] sm:shadow-2xl">
        <FakeStatusBar />
           <div className="h-full overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {children}
        </div>
        <Navbar />
      </div>
    </div>
  );
}