"use client";

import { useState } from "react";
import { type FleetSession } from "@/lib/api/auth";
import { BrandMark } from "@/features/auth/components/brand-mark";
import styles from "./super-admin-dashboard.module.css";

interface SuperAdminDashboardProps {
  session?: FleetSession | null;
  onSignOut?: () => void;
  signingOut?: boolean;
}

type NavKey =
  | "dashboard"
  | "fleet"
  | "vehicles"
  | "live-tracking"
  | "trips"
  | "drivers"
  | "maintenance"
  | "fuel-energy"
  | "cargo"
  | "intelligence"
  | "finance"
  | "administration";

type OverviewTab = "overview" | "performance" | "utilization" | "costs";
type TrendTab = "trend" | "trips" | "utilization" | "efficiency";

const NAV_ITEMS: { key: NavKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "fleet", label: "Fleet" },
  { key: "vehicles", label: "Vehicles" },
  { key: "live-tracking", label: "Live Tracking" },
  { key: "trips", label: "Trips" },
  { key: "drivers", label: "Drivers" },
  { key: "maintenance", label: "Maintenance" },
  { key: "fuel-energy", label: "Fuel & Energy" },
  { key: "cargo", label: "Cargo" },
  { key: "intelligence", label: "Intelligence" },
  { key: "finance", label: "Finance" },
  { key: "administration", label: "Administration" },
];

const HERO_SLIDES = [
  { health: "98%", routes: "24", transit: "67", co2: "−14%" },
  { health: "96%", routes: "21", transit: "58", co2: "−11%" },
  { health: "99%", routes: "27", transit: "72", co2: "−16%" },
  { health: "97%", routes: "22", transit: "61", co2: "−13%" },
];

function NavIcon({ item }: { item: NavKey }) {
  switch (item) {
    case "dashboard":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <rect x="11" y="3" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <rect x="3" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <rect x="11" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "fleet":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 3l7 3.5-7 3.5-7-3.5L10 3zM3 10l7 3.5 7-3.5M3 13.5L10 17l7-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "vehicles":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M2.5 5.5h9.5v7.5H2.5V5.5zm9.5 2.5h3.2l2.3 2.3V13H12V8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="5.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="14.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "live-tracking":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 17s5-4.7 5-8.5a5 5 0 10-10 0C5 12.3 10 17 10 17z" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="10" cy="8.5" r="1.8" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "trips":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="5" cy="14" r="2" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="15" cy="6" r="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6.8 13.2C9 12 9.5 8 13 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "drivers":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.4" />
          <path d="M4.5 16.5a5.5 5.5 0 0111 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "maintenance":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M12.5 4.5a3.5 3.5 0 00-4.2 4.9L4 13.7a1.5 1.5 0 002.1 2.1l4.3-4.3a3.5 3.5 0 004.9-4.2l-2 2-1.8-1.8 2-2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case "fuel-energy":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M11 2.5L5 11h5l-1 6.5 6-8.5h-5l1-6.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case "cargo":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 2.5l6.5 3.5v8L10 17.5 3.5 14V6L10 2.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M3.5 6L10 9.5 16.5 6M10 9.5v8" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "intelligence":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 15V9m4 6V5m4 10v-4m4 4V7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "finance":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="3" y="4.5" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M3 8.5h14" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "administration":
      return (
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 3.2v1.6m0 10.4v1.6M3.2 10h1.6m10.4 0h1.6M5.2 5.2l1.1 1.1m7.4 7.4l1.1 1.1M14.8 5.2l-1.1 1.1m-7.4 7.4l-1.1 1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function SuperAdminDashboard({ session, onSignOut, signingOut }: SuperAdminDashboardProps) {
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [overviewTab, setOverviewTab] = useState<OverviewTab>("overview");
  const [trendTab, setTrendTab] = useState<TrendTab>("trend");
  const [heroSlide, setHeroSlide] = useState(0);
  const [fleetScope, setFleetScope] = useState("All Fleets (Global)");
  const [trendWindow, setTrendWindow] = useState("Last 7 Days");
  const [accountOpen, setAccountOpen] = useState(false);

  const slide = HERO_SLIDES[heroSlide];

  return (
    <div className={styles.workspace}>
      {/* Left Navigation Sidebar */}
      <aside className={styles.sidebar} aria-label="Primary navigation">
        <div className={styles.sidebarBrand}>
          <div className={styles.brandRow}>
            <BrandMark />
            <span>L&rsquo;s Fleet Ops</span>
          </div>
          <p className={styles.brandTagline}>Quiet surfaces. Powerful signals.</p>
        </div>

        <button type="button" className={styles.roleSwitcher}>
          <span className={styles.roleBadge} aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none">
              <path d="M2.5 11.5L4 5.5l4 3 4-3 1.5 6h-11z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            </svg>
          </span>
          <span className={styles.roleMeta}>
            <strong>Super Admin</strong>
            <span>{session?.organization?.name || "Global Workspace"}</span>
          </span>
          <svg className={styles.chevron} viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4.5 6.5L8 10l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <nav className={styles.navList}>
          {NAV_ITEMS.map((item) => {
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setActiveNav(item.key)}
              >
                <span className={styles.navIcon}>
                  <NavIcon item={item.key} />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={styles.sidebarFooter}>
          <button type="button" className={styles.healthPill}>
            <span className={styles.healthDot} />
            <span className={styles.healthText}>
              <strong>System Health</strong>
              <span>All Systems Operational</span>
            </span>
            <svg className={styles.chevron} viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M6 4.5L9.5 8 6 11.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className={styles.versionRow}>
            <span>CHROMA MOTION&trade;</span>
            <span>v1.0.0</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={styles.mainColumn}>
        <header className={styles.topBar}>
          <div className={styles.searchBox}>
            <svg className={styles.searchIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M13.2 13.2L17 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Search fleet, vehicle, trip, driver, or asset..."
              aria-label="Search fleet, vehicle, trip, driver, or asset"
            />
            <kbd className={styles.shortcut}>⌘ K</kbd>
          </div>

          <div className={styles.topActions}>
            <button type="button" className={styles.iconBtn} aria-label="Notifications">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M10 3a4.5 4.5 0 00-4.5 4.5v3.2L4 13h12l-1.5-2.3V7.5A4.5 4.5 0 0010 3zM8.5 15a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className={styles.notifDot} />
            </button>

            <button type="button" className={styles.iconBtn} aria-label="Modules">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <rect x="4" y="4" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
                <rect x="11.5" y="4" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
                <rect x="4" y="11.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
                <rect x="11.5" y="11.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>

            <button type="button" className={styles.quickActionBtn}>
              <span>+ Quick Action</span>
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4.5 6.5L8 10l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <div className={styles.dateTime}>
              <span>Tue, Jan 28, 2025</span>
              <span className={styles.dateDivider}>|</span>
              <span>10:24 AM (UTC+8)</span>
            </div>

            <div className={styles.avatarWrap}>
              <button
                type="button"
                className={styles.avatarBtn}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((open) => !open)}
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="10" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M4.5 16.5a5.5 5.5 0 0111 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>

              {accountOpen && (
                <div className={styles.accountMenu}>
                  <p className={styles.accountName}>{session?.user?.display_name || "Super Admin"}</p>
                  {onSignOut && (
                    <button
                      type="button"
                      className={styles.signOutBtn}
                      disabled={signingOut}
                      onClick={onSignOut}
                    >
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className={styles.dashboard}>
          {/* Command Header */}
          <div className={styles.commandHeader}>
            <div>
              <p className={styles.eyebrow}>SUPER ADMIN DASHBOARD</p>
              <h1 className={styles.pageTitle}>Fleet Operations Command</h1>
              <p className={styles.pillars}>
                <span>REAL-TIME</span>
                <span className={styles.pillarSep}>/</span>
                <span>GLOBAL FLEET CONTROL</span>
                <span className={styles.pillarSep}>/</span>
                <span>PERFORMANCE</span>
                <span className={styles.pillarSep}>/</span>
                <span>INTELLIGENCE</span>
              </p>
            </div>

            <label className={styles.scopeControl}>
              <span className={styles.scopeLabel}>Fleet Scope</span>
              <select
                value={fleetScope}
                onChange={(event) => setFleetScope(event.target.value)}
                aria-label="Fleet Scope"
              >
                <option>All Fleets (Global)</option>
                <option>North America EV</option>
                <option>Europe Logistics</option>
                <option>APAC Express</option>
              </select>
            </label>
          </div>

          {/* Top KPI Strip + Live Tracking Grid */}
          <div className={styles.commandGrid}>
            {/* Left + Center 2x2 / 3-col layout */}
            <div className={styles.leftCenter}>
              {/* Top 4 KPI Cards */}
              <div className={styles.topKpiRow}>
                <div className={styles.kpiCard}>
                  <div className={styles.kpiHead}>
                    <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M2 5h10v8H2V5zm10 3h3.5l2.5 2.5V13h-6V8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                      <circle cx="5.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                      <circle cx="14.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                    <span className={styles.kpiTitle}>Active Vehicles</span>
                  </div>
                  <div className={styles.kpiNumRow}>
                    <span className={styles.kpiNum}>128</span>
                    <span className={styles.kpiDenom}>/156</span>
                  </div>
                  <div className={styles.progressTrack}>
                    <span className={styles.progressFill} style={{ width: "82%" }} />
                  </div>
                </div>

                <div className={styles.kpiCardRow}>
                  <div className={styles.ringWrap}>
                    <svg className={styles.ringSvg} viewBox="0 0 52 52">
                      <circle className={styles.ringTrack} cx="26" cy="26" r="21" />
                      <circle className={styles.ringFill} cx="26" cy="26" r="21" />
                    </svg>
                    <span className={styles.ringText}>94%</span>
                  </div>
                  <span className={styles.kpiTitle}>On-Time Delivery</span>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHead}>
                    <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <circle cx="10" cy="11" r="6" stroke="currentColor" strokeWidth="1.4" />
                      <path d="M10 8v3l2 1.5M8 3h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div className={styles.kpiStatSpread}>
                    <div>
                      <div className={styles.kpiNumRow}>
                        <span className={styles.kpiNum}>6.2</span>
                        <span className={styles.kpiUnit}>min</span>
                      </div>
                      <span className={styles.kpiTitle}>Avg. Route Delay</span>
                    </div>
                    <span className={styles.deltaDown}>&#9650; +14%</span>
                  </div>
                </div>

                <div className={styles.kpiCard}>
                  <div className={styles.kpiHead}>
                    <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="M11 2L4.5 11H10l-1 7 6.5-9H10l1-7z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className={styles.kpiStatSpread}>
                    <div>
                      <div className={styles.kpiNumRow}>
                        <span className={styles.kpiNum}>2.8</span>
                        <span className={styles.kpiUnit}>kWh/km</span>
                      </div>
                      <span className={styles.kpiTitle}>Energy Efficiency</span>
                    </div>
                    <span className={styles.deltaGood}>&#9660; -3.9%</span>
                  </div>
                </div>
              </div>

              {/* Middle Section: Fleet Health + Vehicle Status + Central Fleet Overview Hero */}
              <div className={styles.middleRow}>
                <div className={styles.statusStack}>
                  <section className={styles.panelCard}>
                    <header className={styles.panelHeader}>
                      <h2>Fleet Health</h2>
                      <span aria-hidden="true">&rsaquo;</span>
                    </header>
                    <div className={styles.healthBody}>
                      <div className={styles.bigRingWrap}>
                        <svg className={styles.bigRingSvg} viewBox="0 0 80 80">
                          <circle className={styles.bigRingTrack} cx="40" cy="40" r="32" />
                          <circle className={styles.bigRingFill} cx="40" cy="40" r="32" />
                        </svg>
                        <div className={styles.bigRingCenter}>
                          <strong>98%</strong>
                          <span>Fleet Health</span>
                        </div>
                      </div>
                      <ul className={styles.breakdownList}>
                        <li>
                          <span className={styles.dotVolt} />
                          <span>Operational</span>
                          <strong>128</strong>
                        </li>
                        <li>
                          <span className={styles.dotCyan} />
                          <span>In Transit</span>
                          <strong>14</strong>
                        </li>
                        <li>
                          <span className={styles.dotAmber} />
                          <span>In Maintenance</span>
                          <strong>6</strong>
                        </li>
                        <li>
                          <span className={styles.dotPink} />
                          <span>Issues (Attention)</span>
                          <strong>2</strong>
                        </li>
                      </ul>
                    </div>
                  </section>

                  <section className={styles.panelCard}>
                    <header className={styles.panelHeader}>
                      <h2>Vehicle Status</h2>
                      <span aria-hidden="true">&rsaquo;</span>
                    </header>
                    <ul className={styles.vehicleStatusList}>
                      <li>
                        <span className={styles.statusBadgeVolt}>&#9654;</span>
                        <span>On Route</span>
                        <strong>67</strong>
                      </li>
                      <li>
                        <span className={styles.statusBadgeNeutral}>&#10074;&#10074;</span>
                        <span>Idle (Ready)</span>
                        <strong>38</strong>
                      </li>
                      <li>
                        <span className={styles.statusBadgeAmber}>&#128295;</span>
                        <span>In Maintenance</span>
                        <strong>6</strong>
                      </li>
                      <li>
                        <span className={styles.statusBadgeRed}>!</span>
                        <span>Issue / Off Route</span>
                        <strong>2</strong>
                      </li>
                    </ul>
                  </section>
                </div>

                {/* Central Hero Fleet Card */}
                <section className={styles.heroCard}>
                  <div className={styles.heroBg} />
                  <div className={styles.heroScrim} />

                  <div className={styles.heroTabs} role="tablist" aria-label="Fleet hero views">
                    {(
                      [
                        { id: "overview", label: "Fleet Overview" },
                        { id: "performance", label: "Performance" },
                        { id: "utilization", label: "Utilization" },
                        { id: "costs", label: "Costs" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={overviewTab === tab.id}
                        className={`${styles.heroTab} ${overviewTab === tab.id ? styles.heroTabActive : ""}`}
                        onClick={() => setOverviewTab(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className={styles.heroBottom}>
                    <svg className={styles.heroWave} viewBox="0 0 800 54" fill="none" preserveAspectRatio="none">
                      <path
                        d="M0 32 C95 30, 145 14, 220 24 C295 34, 340 46, 415 32 C490 18, 550 10, 620 14 C690 18, 740 42, 800 32"
                        stroke="url(#dashHeroWave)"
                        strokeWidth="2.5"
                      />
                      <circle cx="576" cy="14" r="4" fill="#c8ff29" />
                      <defs>
                        <linearGradient id="dashHeroWave" x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#55e7d6" stopOpacity="0.25" />
                          <stop offset="28%" stopColor="#55e7d6" />
                          <stop offset="52%" stopColor="#ff429e" />
                          <stop offset="75%" stopColor="#c8ff29" />
                          <stop offset="100%" stopColor="#55e7d6" stopOpacity="0.3" />
                        </linearGradient>
                      </defs>
                    </svg>

                    <div className={styles.heroStats}>
                      <div>
                        <span>FLEET HEALTH</span>
                        <strong>{slide.health}</strong>
                      </div>
                      <div>
                        <span>ACTIVE ROUTES</span>
                        <strong>{slide.routes}</strong>
                      </div>
                      <div>
                        <span>IN TRANSIT</span>
                        <strong>{slide.transit}</strong>
                      </div>
                      <div>
                        <span>CO₂ (EST.)</span>
                        <strong>{slide.co2}</strong>
                      </div>
                    </div>

                    <div className={styles.carouselControls}>
                      <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => setHeroSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                      >
                        &lsaquo;
                      </button>
                      <div className={styles.carouselDots}>
                        {HERO_SLIDES.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            aria-label={`Slide ${idx + 1}`}
                            className={idx === heroSlide ? styles.carouselDotActive : styles.carouselDot}
                            onClick={() => setHeroSlide(idx)}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => setHeroSlide((s) => (s + 1) % HERO_SLIDES.length)}
                      >
                        &rsaquo;
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* Right Column: Live Tracking Map */}
            <section className={styles.mapCard}>
              <header className={styles.mapHeader}>
                <div className={styles.mapTitle}>
                  <span className={styles.radarDot} />
                  <h2>Live Tracking</h2>
                </div>
                <div className={styles.mapBadges}>
                  <span className={styles.livePill}>
                    <span className={styles.liveDot} />
                    Live
                  </span>
                  <button type="button" className={styles.expandBtn} aria-label="Expand map">
                    &#x26F6;
                  </button>
                </div>
              </header>

              <div className={styles.mapCanvas}>
                <svg className={styles.mapSvg} viewBox="0 0 360 360" fill="none" preserveAspectRatio="xMidYMid slice">
                  <rect width="360" height="360" fill="#e8eceb" />
                  <path d="M235 0 C225 45, 210 70, 238 115 C258 148, 222 180, 200 218 C178 256, 205 310, 240 360 L360 360 L360 0 Z" fill="#d5e1e4" />
                  <g stroke="#d2d7d6" strokeWidth="1.2">
                    <path d="M0 60 L230 95 M0 125 L215 155 M0 190 L195 225 M0 265 L210 295" />
                    <path d="M55 0 L75 360 M125 0 L140 360 M190 0 L175 360" />
                  </g>
                  {/* Route Line */}
                  <path
                    d="M72 224 C122 222, 152 178, 194 170 C236 162, 260 112, 304 94"
                    stroke="#c8ff29"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <circle cx="72" cy="224" r="7" fill="#ffffff" stroke="#747970" strokeWidth="2.5" />
                  {/* Alert Marker */}
                  <circle cx="236" cy="148" r="14" fill="rgba(255, 71, 61, 0.2)" />
                  <circle cx="236" cy="148" r="9" fill="#ff473d" />
                  <path d="M236 144v4.5m0 2h.01" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                  {/* Destination Pin */}
                  <path d="M304 72c-4.4 0-8 3.6-8 8 0 5.6 8 13.5 8 13.5s8-7.9 8-13.5c0-4.4-3.6-8-8-8z" fill="#c8ff29" />
                  <circle cx="304" cy="80" r="2.8" fill="#17200a" />
                </svg>

                <div className={styles.mapControls}>
                  <button type="button" aria-label="Zoom in">+</button>
                  <button type="button" aria-label="Zoom out">&minus;</button>
                  <button type="button" aria-label="Center map">&#10148;</button>
                </div>

                <div className={styles.mapAlertCard}>
                  <div className={styles.mapAlertIcon} aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none">
                      <path d="M2.5 5.5h9.5v7.5H2.5V5.5zm9.5 2.5h3.2l2.3 2.3V13H12V8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                      <circle cx="5.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                      <circle cx="14.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                  </div>
                  <div className={styles.mapAlertText}>
                    <div className={styles.mapAlertTop}>
                      <strong>V-0842</strong>
                      <span className={styles.deviationBadge}>Route Deviation</span>
                    </div>
                    <p>2.3 km off planned route &middot; 3 min ago</p>
                  </div>
                  <span aria-hidden="true">&rsaquo;</span>
                </div>
              </div>
            </section>
          </div>

          {/* Bottom Row: Fleet Composition + Operations Trend + Recent Alerts */}
          <div className={styles.bottomGrid}>
            <section className={styles.panelCard}>
              <header className={styles.panelHeader}>
                <h2>Fleet Composition</h2>
                <span aria-hidden="true">&rsaquo;</span>
              </header>
              <ul className={styles.compositionList}>
                <li>
                  <div className={styles.compRow}>
                    <span>Heavy Truck (EV)</span>
                    <strong>
                      62 <span>(48%)</span>
                    </strong>
                  </div>
                  <div className={styles.progressTrack}>
                    <span className={styles.progressFill} style={{ width: "68%" }} />
                  </div>
                </li>
                <li>
                  <div className={styles.compRow}>
                    <span>Medium Truck (EV)</span>
                    <strong>
                      34 <span>(27%)</span>
                    </strong>
                  </div>
                  <div className={styles.progressTrack}>
                    <span className={styles.progressFill} style={{ width: "42%" }} />
                  </div>
                </li>
                <li>
                  <div className={styles.compRow}>
                    <span>Light Van (EV)</span>
                    <strong>
                      24 <span>(19%)</span>
                    </strong>
                  </div>
                  <div className={styles.progressTrack}>
                    <span className={styles.progressFill} style={{ width: "30%" }} />
                  </div>
                </li>
                <li>
                  <div className={styles.compRow}>
                    <span>Other</span>
                    <strong>
                      8 <span>(6%)</span>
                    </strong>
                  </div>
                  <div className={styles.progressTrack}>
                    <span className={styles.progressFillMuted} style={{ width: "12%" }} />
                  </div>
                </li>
              </ul>
            </section>

            <section className={styles.panelCard}>
              <header className={styles.trendHeader}>
                <div className={styles.trendTabs} role="tablist" aria-label="Trend metrics">
                  {(
                    [
                      { id: "trend", label: "Operations Trend" },
                      { id: "trips", label: "Trips" },
                      { id: "utilization", label: "Utilization" },
                      { id: "efficiency", label: "Efficiency" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={trendTab === tab.id}
                      className={`${styles.trendTab} ${trendTab === tab.id ? styles.trendTabActive : ""}`}
                      onClick={() => setTrendTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <select
                  className={styles.windowSelect}
                  value={trendWindow}
                  onChange={(event) => setTrendWindow(event.target.value)}
                  aria-label="Time window"
                >
                  <option>Last 7 Days</option>
                  <option>Last 30 Days</option>
                  <option>Last 90 Days</option>
                </select>
              </header>

              <div className={styles.chartWrap}>
                <svg className={styles.chartSvg} viewBox="0 0 600 130" fill="none">
                  <g stroke="#e3e5df" strokeWidth="1" strokeDasharray="3 3">
                    <line x1="40" y1="15" x2="580" y2="15" />
                    <line x1="40" y1="42" x2="580" y2="42" />
                    <line x1="40" y1="70" x2="580" y2="70" />
                    <line x1="40" y1="98" x2="580" y2="98" />
                  </g>
                  <g fill="#747970" fontSize="10">
                    <text x="6" y="18">100%</text>
                    <text x="12" y="45">95%</text>
                    <text x="12" y="73">90%</text>
                    <text x="12" y="101">85%</text>
                    <text x="12" y="122">80%</text>
                  </g>
                  {/* Volt series */}
                  <path
                    d="M45 64 C110 56, 150 48, 215 62 C280 76, 330 42, 395 40 C460 38, 515 26, 575 24"
                    stroke="#b8f224"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Cyan series */}
                  <path
                    d="M45 86 C110 78, 160 66, 225 78 C290 90, 340 62, 405 64 C470 66, 515 58, 575 52"
                    stroke="#48d8c8"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  {/* Pink series */}
                  <path
                    d="M45 104 C115 96, 165 88, 230 96 C295 104, 345 78, 410 78 C475 78, 520 72, 575 62"
                    stroke="#ff429e"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  {[45, 133, 221, 310, 398, 486, 575].map((x, idx) => {
                    const labels = ["Jan 22", "Jan 23", "Jan 24", "Jan 25", "Jan 26", "Jan 27", "Jan 28"];
                    return (
                      <text key={x} x={x} y="126" textAnchor="middle" fill="#747970" fontSize="10">
                        {labels[idx]}
                      </text>
                    );
                  })}
                </svg>
              </div>

              <div className={styles.trendSummary}>
                <div>
                  <span className={styles.legendLabel}>
                    <span className={styles.dotVolt} /> On-Time Delivery
                  </span>
                  <strong>
                    94% <span className={styles.deltaGood}>&#9650; +2.1 pp</span>
                  </strong>
                </div>
                <div>
                  <span className={styles.legendLabel}>
                    <span className={styles.dotCyan} /> Utilization
                  </span>
                  <strong>
                    87% <span className={styles.deltaGood}>&#9650; +3.4 pp</span>
                  </strong>
                </div>
                <div>
                  <span className={styles.legendLabel}>
                    <span className={styles.dotPink} /> Energy Efficiency
                  </span>
                  <strong>
                    2.8 <small>kWh/km</small> <span className={styles.deltaGood}>&#9660; -3.9%</span>
                  </strong>
                </div>
              </div>
            </section>

            <section className={styles.panelCard}>
              <header className={styles.panelHeader}>
                <div className={styles.alertsTitle}>
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M10 3a4.5 4.5 0 00-4.5 4.5v3.2L4 13h12l-1.5-2.3V7.5A4.5 4.5 0 0010 3z" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  <h2>Recent Alerts</h2>
                </div>
                <button type="button" className={styles.viewAllBtn}>
                  View All &rarr;
                </button>
              </header>

              <ul className={styles.alertsList}>
                <li className={styles.alertRed}>
                  <div>
                    <strong>Route deviation — V-0842</strong>
                    <span>2.3 km off planned route</span>
                  </div>
                  <time>3 min ago</time>
                </li>
                <li className={styles.alertAmber}>
                  <div>
                    <strong>Maintenance due — V-0719</strong>
                    <span>Scheduled service in 48 km</span>
                  </div>
                  <time>18 min ago</time>
                </li>
                <li className={styles.alertPink}>
                  <div>
                    <strong>Low energy — V-0661</strong>
                    <span>18% remaining (&asymp; 74 km)</span>
                  </div>
                  <time>27 min ago</time>
                </li>
                <li className={styles.alertCyan}>
                  <div>
                    <strong>Trip delay — TR-4198</strong>
                    <span>Est. +6 min (traffic congestion)</span>
                  </div>
                  <time>39 min ago</time>
                </li>
              </ul>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
