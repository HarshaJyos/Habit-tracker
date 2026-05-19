import React, { useEffect, useRef, useState } from "react";
import { Brain, Sparkles, Shield, ArrowRight, Layers, Volume2, CloudLightning } from "lucide-react";
import { auth, googleProvider } from "../config/firebase";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { useToast } from "../hooks/useToast";

export const Home: React.FC<{
  onNavigate: (view: string) => void;
}> = ({ onNavigate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [activeSlide, setActiveSlide] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Background particle engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      opacity: number;
    }> = [];

    for (let i = 0; i < 60; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 1,
        opacity: Math.random() * 0.3 + 0.2,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.fillStyle = `rgba(95, 168, 163, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Subtle connection lines
      particles.forEach((p1, i) => {
        particles.slice(i + 1).forEach((p2) => {
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 150) {
            ctx.strokeStyle = `rgba(95, 168, 163, ${0.1 * (1 - distance / 150)})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        });
      });

      requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      if (token) {
        localStorage.setItem('google_drive_access_token', token);
        localStorage.setItem('google_drive_token_timestamp', Date.now().toString());
      }
      toast.success("Welcome to LOAH!");
      onNavigate("dashboard");
    } catch (err: any) {
      console.error(err);
      toast.error("Authentication failed. Please try again.");
    }
  };

  const pillars = [
    {
      icon: <CloudLightning className="text-[#FF8A5B]" size={28} />,
      title: "Routines that bypass ADHD freeze",
      desc: "Step-by-step player with custom timers and audio prompts to slide through hard blockages.",
    },
    {
      icon: <Brain className="text-[#5FA8A3]" size={28} />,
      title: "Mind dumps that sort in one tap",
      desc: "Unload cluttered thoughts instantly, and organize them into tasks or projects later.",
    },
    {
      icon: <Layers className="text-[#C7B8EA]" size={28} />,
      title: "Elastic Habits that protect your streak",
      desc: "No more all-or-nothing failures. Adjust targets based on daily energy levels without shame.",
    },
  ];

  const features = [
    {
      badge: "ROUTINE PLAYER",
      title: "Tactile step player with audio focus signals.",
      desc: "Built to provide micro-dopamine kicks per completed step, holding your attention until completion.",
    },
    {
      badge: "ELASTIC MATH",
      title: "Flexible targets aligned to low/mid/high energy.",
      desc: "Scale daily goals from Mini to Elite. Keep streaks alive even when your energy drops to zero.",
    },
    {
      badge: "SYNC ENGINE",
      title: "Real-time cloud database with local fallback.",
      desc: "Changes persist offline immediately. Syncs seamlessly with other devices once reconnected.",
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % features.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [features.length]);

  return (
    <div className="w-full h-screen overflow-y-auto bg-[#2F4858] text-white font-sans relative scroll-smooth selection:bg-[#5FA8A3]/30">
      {/* Background Canvas Particles */}
      <canvas ref={canvasRef} className="fixed inset-0 -z-10 opacity-30 pointer-events-none" />

      {/* Dynamic Cursor Lightspot */}
      <div
        className="fixed inset-0 -z-10 opacity-10 pointer-events-none transition-all duration-1000 hidden md:block"
        style={{
          background: `radial-gradient(circle 250px at ${mousePosition.x}px ${mousePosition.y}px, rgba(95, 168, 163, 0.4), transparent 80%)`,
        }}
      />

      {/* Hero Section */}
      <section className="min-h-screen flex flex-col justify-between px-6 py-12 max-w-7xl mx-auto relative">
        {/* Navigation Header */}
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-loah bg-[#5FA8A3] flex items-center justify-center shadow-md">
              <span className="text-xl font-black text-white">L</span>
            </div>
            <span className="text-2xl font-black tracking-wider text-[#DDEBE8]">LOAH</span>
          </div>

          <button
            onClick={handleGoogleSignIn}
            className="hidden sm:block bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/30 text-white rounded-loah px-5 py-2.5 text-sm font-semibold transition-all active:scale-95 shadow-sm"
          >
            Dashboard Login
          </button>
        </div>

        {/* Central Brand Body */}
        <div className="my-auto py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-8 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#5FA8A3]/30 bg-[#5FA8A3]/10 backdrop-blur-md">
              <Sparkles size={14} className="text-[#5FA8A3]" />
              <span className="text-xs font-bold tracking-widest text-[#5FA8A3] uppercase">
                Now in Version 2.0
              </span>
            </div>

            <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[1.1] text-white">
              Your brain finally <br />
              <span className="text-[#5FA8A3] relative">
                has a home.
                <span className="absolute left-0 bottom-1 w-full h-1 bg-[#5FA8A3] rounded-full opacity-35" />
              </span>
            </h1>

            <p className="text-lg md:text-xl text-gray-300 max-w-xl leading-relaxed font-light">
              LOAH is an offline-first system engineered specifically for how ADHD brains function. Build flexible streaks, slide through initiation blocks, and empty your memory loops instantly.
            </p>

            {/* Premium CTA Panel */}
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <button
                onClick={handleGoogleSignIn}
                className="bg-[#5FA8A3] hover:bg-[#5FA8A3]/90 text-white rounded-loah px-8 py-4 text-base font-bold shadow-lg shadow-[#5FA8A3]/20 hover:shadow-[#5FA8A3]/40 active:scale-95 transition-all duration-150 flex items-center justify-center gap-2.5"
              >
                <span>Continue with Google</span>
                <ArrowRight size={18} />
              </button>

              <button
                onClick={() => onNavigate("dashboard")}
                className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-[#DDEBE8] rounded-loah px-8 py-4 text-base font-bold backdrop-blur-sm shadow-md active:scale-95 transition-all duration-150 text-center"
              >
                Try Guest Mode
              </button>
            </div>

            {/* Testimonial Quote badge */}
            <div className="flex items-center gap-3 border-l-2 border-[#FF8A5B]/50 pl-4 py-1.5 max-w-md">
              <p className="text-xs italic text-gray-400">
                "The first system that doesn't make me feel guilty for having low energy days. The elastic habit streaks saved my sanity."
              </p>
            </div>
          </div>

          {/* Sliding feature showcase card (Right side) */}
          <div className="lg:col-span-5 relative w-full flex justify-center">
            <div className="w-full max-w-sm bg-[#2F4858] border border-white/10 rounded-loah-xl shadow-2xl p-6 relative overflow-hidden backdrop-blur-md">
              <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-[#5FA8A3]/10 blur-xl" />
              
              <div className="space-y-4">
                <span className="text-[10px] font-bold tracking-widest text-[#FF8A5B] bg-[#FF8A5B]/10 border border-[#FF8A5B]/20 px-2 py-0.5 rounded">
                  {features[activeSlide].badge}
                </span>
                
                <h3 className="text-xl font-bold text-white transition-all duration-300 leading-tight">
                  {features[activeSlide].title}
                </h3>
                
                <p className="text-sm text-gray-300 transition-all duration-300 leading-relaxed font-light">
                  {features[activeSlide].desc}
                </p>

                {/* Progress Indicators */}
                <div className="flex gap-2 pt-2">
                  {features.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSlide(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === activeSlide ? "bg-[#5FA8A3] w-6" : "bg-white/20 w-2"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Core Pillars List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-white/10 pt-8 mt-12">
          {pillars.map((p, idx) => (
            <div key={idx} className="space-y-3 group text-left">
              <div className="w-12 h-12 rounded-loah bg-white/5 border border-white/10 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                {p.icon}
              </div>
              <h3 className="text-base font-bold text-[#DDEBE8]">{p.title}</h3>
              <p className="text-sm text-gray-400 font-light leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
export default Home;