import { BlurFade } from "@/components/ui/blur-fade"
import { MagicCard } from "@/components/ui/magic-card"
import { Marquee } from "@/components/ui/marquee"
import { NumberTicker } from "@/components/ui/number-ticker"
import { ShimmerButton } from "@/components/ui/shimmer-button"
import { WordRotate } from "@/components/ui/word-rotate"
import { CupWaves } from "@/components/waves"
import { Ambiance } from "@/components/ambiance"
import { AmbassadeursModal, openAmbassadeurs } from "@/components/ambassadeurs"
import { ConfidentialiteModal, openConfidentialite } from "@/components/rgpd"
import { ProgrammeDetail } from "@/components/programme-detail"
import { Picto, type PictoName } from "@/components/pictos"
import { SiteMap } from "@/components/site-map"
import { Sky } from "@/components/sky"
import { Ticketing } from "@/components/ticketing"
import { cn } from "@/lib/utils"
import { useRef, useState, type ReactNode } from "react"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import { Float, ParallaxImage, SmoothScroll, useScrolled } from "@/components/motion"
import { ScrollProgress } from "@/components/ui/scroll-progress"

const NAV = [
  { href: "#programme", label: "Programme" },
  { href: "#ambiance", label: "L'esprit" },
  { href: "#chiffres", label: "Le festival" },
  { href: "#goodies", label: "Goodies" },
  { href: "#infos", label: "Infos pratiques" },
  { href: "#ambassadeurs", label: "Ambassadeurs" },
]

const BAND = [
  "Concerts",
  "Ateliers",
  "Marché",
  "Brunch",
  "Scène ouverte",
  "Golden hour",
  "#PrenezLair",
]

const DAYS = [
  {
    day: "Samedi 29 mai",
    title: "On flâne, puis on monte le son",
    hours: "14h – 1h",
    color: "#1b1650",
    text: "text-white",
    slots: [
      { time: "14h – 19h", label: "Marché de 30 créateurs, food trucks, stands d'associations", price: "Gratuit" },
      { time: "19h – 1h", label: "Soirée concerts : 5 groupes lyonnais", price: "12 € prévente · 15 € sur place" },
    ],
    img: "img/samedi-coucher-soleil.jpg",
    alt: "Vue d'en haut : la foule danse devant la grande scène du parc, entourée d'arbres, au coucher du soleil",
    glow: ["#9bd8ff", "#ffb0d0"],
  },
  {
    day: "Dimanche 30 mai",
    title: "Le jour, on fabrique",
    hours: "10h – 19h",
    color: "#14734a",
    text: "text-white",
    slots: [
      { time: "10h – 19h", label: "Brunch, ateliers enfants, scène ouverte, marché, food trucks", price: "Gratuit" },
    ],
    img: "img/dimanche-atelier-enfants.jpg",
    alt: "Enfants qui tissent et modèlent l'argile sous la tente de l'atelier enfants, dans le parc",
    glow: ["#ffb0d0", "#ff5a1f"],
  },
]

const GOODIES = [
  { src: "img/app_gobelet.png", label: "Le gobelet réutilisable", note: "Consigné, lavé, réutilisé." },
  { src: "img/app_totebag.png", label: "Le tote bag", note: "Pour le marché du dimanche." },
  { src: "img/merchandising.jpg", label: "Le merchandising", note: "Bob, gourde, badges et stickers aux couleurs du festival." },
]

const ACCESS: { mode: string; detail: string; bg: string; picto: PictoName }[] = [
  { mode: "Tram", detail: "Arrêt au plus près du parc — le plus simple.", bg: "bg-ciel", picto: "tram" },
  { mode: "Vélo", detail: "Parking vélo surveillé à l'entrée.", bg: "bg-crepuscule", picto: "velo" },
  { mode: "À pied", detail: "Fléchage manche à air depuis le centre.", bg: "bg-white", picto: "marche" },
]

const ON_SITE: { picto: PictoName; title: string; text: string }[] = [
  { picto: "accueil", title: "Accueil", text: "À l'entrée principale, pendant tout le festival : infos, objets trouvés, consigne des gobelets." },
  { picto: "secours", title: "Poste de secours", text: "Ouvert les 2 jours, soirée comprise, à côté de l'entrée. Tenu par des secouristes agréés, avec la mairie." },
  { picto: "wc", title: "Toilettes", text: "Trois blocs répartis sur le site (marché, food trucks, scène), dont des cabines accessibles PMR." },
  { picto: "eau", title: "Points d'eau", text: "Trois fontaines d'eau potable gratuites. Viens avec ta gourde, ou remplis ton gobelet." },
  { picto: "pmr", title: "Accès PMR", text: "Entrée de plain-pied avec dépose-minute, chemin stabilisé jusqu'à la scène, plateforme surélevée et toilettes adaptées." },
]

function Logo({ className }: { className?: string }) {
  return <img src="img/logo-grand-air.png?v=4" alt="Grand Air" className={cn("h-auto select-none", className)} draggable={false} />
}

/** Bandeau d'appel à l'action réutilisé entre les sections. */
function CtaRow({
  text,
  primary,
  secondary,
  dark = false,
}: {
  text: ReactNode
  primary: { label: string; href?: string; onClick?: () => void }
  secondary?: { label: string; href?: string; onClick?: () => void }
  dark?: boolean
}) {
  const btn = (b: { label: string; href?: string; onClick?: () => void }, main: boolean) => {
    const cls = main
      ? "px-7 py-3 font-display text-lg text-white " + (dark ? "shadow-[0_6px_0_#9bd8ff]" : "shadow-[0_6px_0_#1b1650]")
      : cn(
          "inline-flex items-center gap-2 rounded-full border-2 px-6 py-2.5 font-display text-lg transition hover:-translate-y-0.5",
          dark ? "border-white/70 text-white hover:bg-white hover:text-nuit" : "border-nuit text-nuit hover:bg-nuit hover:text-white",
        )
    if (main) {
      const inner = (
        <ShimmerButton type="button" onClick={b.onClick} background="#ff5a1f" shimmerColor="#ffffff" borderRadius="999px" className={cls}>
          {b.label}
        </ShimmerButton>
      )
      return b.href ? <a href={b.href} className="inline-block">{inner}</a> : inner
    }
    return b.href ? (
      <a href={b.href} className={cls}>{b.label} <span aria-hidden>→</span></a>
    ) : (
      <button type="button" onClick={b.onClick} className={cls}>{b.label} <span aria-hidden>→</span></button>
    )
  }
  return (
    <BlurFade inView>
      <div
        className={cn(
          "mt-14 flex flex-col items-start justify-between gap-6 rounded-[2rem] p-6 sm:p-8 md:flex-row md:items-center",
          dark ? "bg-white/10 ring-1 ring-white/15" : "bg-ciel-pale ring-2 ring-nuit/10",
        )}
      >
        <p className={cn("max-w-xl font-display text-2xl leading-tight sm:text-3xl md:max-w-md lg:max-w-xl", dark ? "text-white" : "text-nuit")}>{text}</p>
        <div className="flex shrink-0 flex-wrap items-center gap-4">
          {btn(primary, true)}
          {secondary && btn(secondary, false)}
        </div>
      </div>
    </BlurFade>
  )
}

function TicketButton({ className, children = "Prendre mon billet" }: { className?: string; children?: ReactNode }) {
  return (
    <a href="#billets" className="inline-block">
      <ShimmerButton
        background="#ff5a1f"
        shimmerColor="#ffffff"
        borderRadius="999px"
        className={cn("px-7 py-3 font-display text-lg tracking-wide text-white shadow-[0_6px_0_#1b1650]", className)}
      >
        {children}
      </ShimmerButton>
    </a>
  )
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const scrolled = useScrolled()
  const reduce = useReducedMotion()
  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress: hp } = useScroll({ target: heroRef, offset: ["start start", "end start"] })
  const textY = useTransform(hp, [0, 1], [0, -140])
  const textOpacity = useTransform(hp, [0, 0.75], [1, 0])
  const photoY = useTransform(hp, [0, 1], [0, 90])
  const photoScale = useTransform(hp, [0, 1], [1, 1.12])
  const skyY = useTransform(hp, [0, 1], [0, 180])
  return (
    <div className="min-h-screen overflow-x-clip font-body">
      {/* ---------- Header ---------- */}
      <SmoothScroll />
      <ScrollProgress className="z-[60] h-1 bg-none bg-manche" />
      <header
        className={cn(
          "sticky top-0 z-40 transition-all duration-500",
          scrolled ? "border-b border-nuit/10 bg-white/80 shadow-[0_8px_30px_-12px_rgba(27,22,80,0.25)] backdrop-blur-xl" : "border-b border-transparent bg-[#7fcbff]"
        )}
      >
        <div className={cn("mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 transition-all duration-500", scrolled ? "py-2" : "py-4")}>
          <a href="#top" aria-label="Grand Air — accueil">
            <Logo className={cn("transition-all duration-500", scrolled ? "w-16 sm:w-20" : "w-20 sm:w-28")} />
          </a>
          <nav aria-label="Navigation principale" className="hidden gap-7 text-sm font-bold md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} onClick={n.href === "#ambassadeurs" ? (e) => { e.preventDefault(); openAmbassadeurs() } : undefined} className="text-nuit/80 transition hover:text-manche">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <TicketButton className="px-4 py-2 text-sm sm:px-5 sm:text-base">Billetterie</TicketButton>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              className="grid h-11 w-11 place-items-center rounded-full border-2 border-nuit md:hidden"
            >
              <span className="relative block h-3.5 w-5">
                <span className={cn("absolute left-0 top-0 h-0.5 w-5 bg-nuit transition", menuOpen && "top-1.5 rotate-45")} />
                <span className={cn("absolute left-0 top-1.5 h-0.5 w-5 bg-nuit transition", menuOpen && "opacity-0")} />
                <span className={cn("absolute left-0 top-3 h-0.5 w-5 bg-nuit transition", menuOpen && "top-1.5 -rotate-45")} />
              </span>
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="menu-mobile" aria-label="Navigation mobile" className="border-t border-nuit/10 bg-white px-5 pb-5 md:hidden">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={(e) => {
                  setMenuOpen(false)
                  if (n.href === "#ambassadeurs") {
                    e.preventDefault()
                    openAmbassadeurs()
                  }
                }}
                className="block border-b border-nuit/10 py-3 font-display text-2xl text-nuit last:border-0 hover:text-manche"
              >
                {n.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main>
        {/* ---------- Hero ---------- */}
        <section id="top" ref={heroRef} className="relative isolate overflow-hidden bg-gradient-to-b from-[#7fcbff] via-ciel to-[#c8ebff]">
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={reduce ? undefined : { y: skyY }}>
            <Sky />
          </motion.div>
          {/* Photo (desktop) : grand calque à droite, fondu sur les 4 côtés */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-[72%] items-center pt-10 md:flex lg:w-[66%]">
            <BlurFade delay={0.3} direction="left" className="w-full">
              <motion.div style={reduce ? undefined : { y: photoY, scale: photoScale }}>
                <img src="img/hero-parc-concert.png" alt="" className="hero-photo w-full max-w-none" />
              </motion.div>
            </BlurFade>
          </div>
          <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-6 px-5 pt-14 pb-10 md:grid-cols-[1fr_1.15fr] md:pb-0 md:gap-10 md:pt-20">
            <motion.div className="md:pb-20" style={reduce ? undefined : { y: textY, opacity: textOpacity }}>
              <BlurFade delay={0.05}>
                <p className="mb-4 inline-block rounded-full bg-crepuscule px-4 py-1 text-sm font-bold uppercase tracking-wider">
                  29 + 30 mai 2027 · Lyon
                </p>
              </BlurFade>
              <BlurFade delay={0.15}>
                <h1 className="font-display text-[3.4rem] leading-[0.9] text-nuit sm:text-7xl lg:text-8xl">
                  Prenez
                  <br />
                  l'air<span className="text-manche">.</span>
                </h1>
              </BlurFade>
              <BlurFade delay={0.25}>
                <div className="mt-6 flex flex-col gap-x-3 text-2xl font-bold sm:flex-row sm:items-baseline sm:text-3xl">
                  <span>Deux jours de</span>
                  <WordRotate
                    words={["concerts", "ateliers", "brunchs", "marché", "golden hour"]}
                    className="font-display text-manche"
                  />
                </div>
                <p className="mt-4 max-w-md text-lg text-nuit/90">
                  Le festival en plein air de l'association Les Pieds sur Terre. Un parc, du vent, de la musique — et
                  toute la ville invitée.
                </p>
              </BlurFade>
              <BlurFade delay={0.35}>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <TicketButton />
                  <a href="#programme" className="font-bold underline decoration-manche decoration-2 underline-offset-4 hover:text-manche">
                    Voir le programme
                  </a>
                </div>
              </BlurFade>
            </motion.div>

            {/* Photo (mobile : sous le texte) */}
            <div className="-mr-5 md:hidden">
              <img
                src="img/hero-parc-concert.png"
                alt="Le parc en fin de journée : la grande scène, les arbres et le public sur la pelouse"
                fetchPriority="high"
                className="hero-photo-mobile w-[112%] max-w-none"
              />
            </div>
          </div>
          <CupWaves className="relative z-20 -mt-6 h-24 md:-mt-10 md:h-36" />
        </section>

        {/* ---------- Bandeau défilant ---------- */}
        <section aria-label="Au programme" className="relative overflow-hidden bg-manche pt-6 pb-20">
          <div className="-rotate-2 scale-105 bg-nuit py-4 text-white shadow-xl">
            <Marquee pauseOnHover className="[--duration:30s] [--gap:2.5rem]">
              {BAND.map((w) => (
                <span key={w} className="flex items-center gap-10 font-display text-2xl sm:text-3xl">
                  {w}
                  <img src="img/logo_icone.png" alt="" className="h-9 w-auto" />
                </span>
              ))}
            </Marquee>
          </div>
          <div className="relative -mt-3 rotate-2 scale-105 bg-crepuscule py-3 text-nuit">
            <Marquee reverse pauseOnHover className="[--duration:36s] [--gap:2rem]">
              {["29 + 30 mai 2027", "Lyon", "Parc", "Entrée libre le jour", "Concerts le soir", "#PrenezLair"].map((w) => (
                <span key={w} className="flex items-center gap-8 font-display text-xl sm:text-2xl">
                  {w}
                  <span aria-hidden className="text-manche">✦</span>
                </span>
              ))}
            </Marquee>
          </div>
        </section>

        {/* ---------- Programme ---------- */}
        <section id="programme" className="relative -mt-12 rounded-t-[2.5rem] scroll-mt-20 bg-white px-5 pt-20 pb-28">
          <div className="mx-auto max-w-6xl">
            <BlurFade inView>
              <h2 className="font-display text-4xl text-nuit sm:text-5xl md:text-6xl">Un week-end, deux ambiances</h2>
              <p className="mt-3 max-w-xl text-lg text-nuit/70">
                Samedi : le marché l'après-midi, les concerts le soir. Dimanche : la journée en famille. Seule la soirée concerts est payante.
              </p>
            </BlurFade>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {DAYS.map((d, i) => (
                <BlurFade key={d.day} inView delay={0.1 * i} className="h-full">
                  <MagicCard
                    gradientFrom={d.glow[0]}
                    gradientTo={d.glow[1]}
                    gradientColor="rgba(255,255,255,0.12)"
                    className="h-full rounded-[2rem] [&>div:last-child]:h-full"
                  >
                    <div className={cn("flex h-full flex-col overflow-hidden rounded-[2rem]", d.text)} style={{ background: d.color }}>
                      <div className="relative h-48 overflow-hidden sm:h-60">
                        <ParallaxImage src={d.img} alt={d.alt} className="absolute inset-0" speed={0.14} />
                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
                          style={{ background: `linear-gradient(to top, ${d.color}, transparent)` }}
                        />
                      </div>
                      <div className="flex-1 p-6 pt-2 sm:p-8 sm:pt-2">
                      <p className="text-sm font-bold uppercase tracking-widest opacity-80">{d.day}</p>
                      <h3 className="mt-2 font-display text-3xl sm:text-4xl">{d.title}</h3>
                      <p className="mt-1 font-bold text-crepuscule">{d.hours}</p>
                      <ul className="mt-6 space-y-4">
                        {d.slots.map((sl) => {
                          const paid = sl.price !== "Gratuit"
                          const body = (
                            <>
                              <p className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-display text-xl text-crepuscule">{sl.time}</span>
                                <span
                                  className={cn(
                                    "rounded-full px-3 py-0.5 text-sm font-bold",
                                    paid ? "bg-manche text-white" : "bg-white text-nuit"
                                  )}
                                >
                                  {sl.price}
                                </span>
                              </p>
                              <p className="mt-1 text-lg leading-snug">{sl.label}</p>
                              {paid && (
                                <span className="mt-3 inline-flex items-center gap-2 font-display text-lg text-white">
                                  Réserver ma place
                                  <span aria-hidden className="transition group-hover/cta:translate-x-1">→</span>
                                </span>
                              )}
                            </>
                          )
                          return (
                            <li key={sl.time}>
                              {paid ? (
                                <a
                                  href="#billets"
                                  className="group/cta block rounded-2xl bg-manche/25 p-4 ring-2 ring-manche transition hover:-translate-y-0.5 hover:bg-manche/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                >
                                  {body}
                                </a>
                              ) : (
                                <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20">{body}</div>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                      </div>
                    </div>
                  </MagicCard>
                </BlurFade>
              ))}
            </div>
            <ProgrammeDetail />
            <CtaRow
              text={<>Seule la soirée concerts est payante{"\u00a0"}:<br /><span className="text-manche">12{"\u00a0"}€ en prévente</span>, au lieu de 15{"\u00a0"}€ sur place.</>}
              primary={{ label: "Prendre mon billet", href: "#billets" }}
              secondary={{ label: "Voir le plan du site", href: "#plan" }}
            />
          </div>
        </section>

        {/* ---------- Ambiance (photos) ---------- */}
        <Ambiance />

        {/* ---------- Chiffres ---------- */}
        <section id="chiffres" className="relative -mt-12 rounded-t-[2.5rem] scroll-mt-20 bg-nuit px-5 pt-20 pb-28 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 text-center sm:grid-cols-3 sm:gap-6">
            {[
              { n: 30, suffix: "", label: "créateurs au marché" },
              { n: 5, suffix: "", label: "groupes lyonnais samedi soir" },
              { word: "Entrée libre", label: "au marché, ateliers et toutes les activités du dimanche" },
            ].map((s, i) => (
              <BlurFade key={s.label} inView delay={0.1 * i}>
                {"word" in s ? (
                  <p className="flex min-h-[1em] items-center justify-center font-display text-5xl leading-none text-ciel md:h-[1em] md:text-6xl lg:text-7xl">
                    <span className="whitespace-nowrap text-[0.8em]">{s.word}</span>
                  </p>
                ) : (
                  <p className="font-display text-6xl leading-none text-ciel md:text-7xl">
                    <NumberTicker value={s.n} className="text-ciel" />
                    {s.suffix}
                  </p>
                )}
                <p className="mt-2 text-lg text-white/80">{s.label}</p>
              </BlurFade>
            ))}
          </div>
          <div className="mx-auto max-w-6xl">
            <CtaRow
              dark
              text={<>Tu veux faire souffler Grand Air avec nous ?</>}
              primary={{ label: "Devenir ambassadeur", onClick: openAmbassadeurs }}
              secondary={{ label: "Prendre mon billet", href: "#billets" }}
            />
          </div>
        </section>

        {/* ---------- Goodies ---------- */}
        <section id="goodies" className="relative -mt-12 rounded-t-[2.5rem] scroll-mt-20 bg-ciel-pale px-5 pt-20 pb-28">
          <div className="mx-auto max-w-6xl">
            <BlurFade inView>
              <h2 className="font-display text-4xl text-nuit sm:text-5xl md:text-6xl">On repart avec un peu d'air</h2>
            </BlurFade>
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {GOODIES.map((g, i) => (
                <BlurFade key={g.label} inView delay={0.08 * i} className="h-full">
                  <Float distance={24} className="h-full"><figure className="group h-full rounded-[2rem] bg-white p-6 shadow-[0_8px_0_#9bd8ff] transition hover:-translate-y-1">
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-ciel-pale">
                      <img
                        src={g.src}
                        alt={g.label}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    <figcaption className="mt-4">
                      <p className="font-display text-2xl">{g.label}</p>
                      <p className="text-nuit/70">{g.note}</p>
                    </figcaption>
                  </figure></Float>
                </BlurFade>
              ))}
            </div>
            <CtaRow
              text={<>Le gobelet, le tote bag et le merch t'attendent au parc.</>}
              primary={{ label: "Je viens au festival", href: "#billets" }}
              secondary={{ label: "Comment venir", href: "#infos" }}
            />
          </div>
        </section>

        {/* ---------- Infos pratiques ---------- */}
        <section id="infos" className="relative -mt-12 rounded-t-[2.5rem] scroll-mt-20 bg-white px-5 pt-20 pb-28">
          <div className="mx-auto max-w-6xl">
            <BlurFade inView>
              <h2 className="font-display text-4xl text-nuit sm:text-5xl md:text-6xl">
                Moitié tram, <span className="text-manche">moitié vélo</span>
              </h2>
              <p className="mt-3 max-w-xl text-lg text-nuit/70">On vient sans voiture : c'est plus simple, et le parc respire.</p>
            </BlurFade>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {ACCESS.map((a, i) => (
                <BlurFade key={a.mode} inView delay={0.08 * i}>
                  <div className={cn("h-full rounded-[2rem] border-4 border-nuit p-7", a.bg)}>
                    <p className="flex items-center gap-3 font-display text-3xl">
                      <Picto name={a.picto} size={40} />
                      {a.mode}
                    </p>
                    <p className="mt-2 text-lg">{a.detail}</p>
                  </div>
                </BlurFade>
              ))}
            </div>

            {/* Sur place */}
            <BlurFade inView>
              <h3 className="mt-16 font-display text-3xl text-nuit sm:text-4xl">Sur place</h3>
            </BlurFade>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {ON_SITE.map((o, i) => (
                <BlurFade key={o.title} inView delay={0.06 * i}>
                  <div className="h-full rounded-[2rem] bg-ciel-pale p-6 ring-2 ring-nuit/10">
                    <Picto name={o.picto} size={56} label={o.title} />
                    <p className="mt-4 font-display text-2xl">{o.title}</p>
                    <p className="mt-1 text-nuit/80">{o.text}</p>
                  </div>
                </BlurFade>
              ))}
            </div>

            <div className="mt-16">
              <SiteMap />
            </div>
            <CtaRow
              text={<>Tout est prêt ?<br /><span className="text-manche">On se voit au parc</span> les 29 et 30 mai.</>}
              primary={{ label: "Prendre mon billet", href: "#billets" }}
              secondary={{ label: "Revoir le programme", href: "#programme" }}
            />
          </div>
        </section>

        {/* ---------- Billetterie ---------- */}
        <Ticketing />

        {/* ---------- Final ---------- */}
        <section id="fin" className="relative -mt-12 overflow-hidden rounded-t-[2.5rem] bg-white px-5 pt-20 text-center">
          <BlurFade inView>
            <Logo className="mx-auto w-56 md:w-72" />
            <p className="mx-auto mt-6 max-w-lg text-xl font-bold">
              On fait du vent, vous récoltez le grand air. À très vite au parc !
            </p>
            <div className="mt-8">
              <TicketButton>Je prends l'air</TicketButton>
            </div>
          </BlurFade>
          <CupWaves className="-mx-5 mt-16 h-28 w-[calc(100%+2.5rem)] max-w-none md:h-40" />
        </section>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="bg-manche px-5 pb-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
          <p className="font-display text-2xl">#PrenezLair</p>
          <p className="text-sm">
            Grand Air 2027 · Un festival de l'association Les Pieds sur Terre · Lyon
          </p>
          <p className="flex flex-col items-center gap-1 text-sm opacity-90 md:items-end">
            <button type="button" onClick={openConfidentialite} className="font-bold underline decoration-white/60 decoration-2 underline-offset-4 hover:decoration-white">
              Confidentialité & RGPD
            </button>
            <span>
              Site conçu par{" "}
              <a href="https://coolz33.github.io/echo/" target="_blank" rel="noreferrer" className="font-bold underline decoration-white/60 decoration-2 underline-offset-4 hover:decoration-white">
                l'agence ÉCHO
              </a>
            </span>
          </p>
        </div>
      </footer>
      <AmbassadeursModal />
      <ConfidentialiteModal />
    </div>
  )
}
