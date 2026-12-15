"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { type FleetSession, type Membership, readSession, signIn, signOut } from "@/lib/api/auth";
import { SuperAdminDashboard } from "@/features/dashboard/components/super-admin-dashboard";
import { BrandMark } from "./brand-mark";
import styles from "./login-screen.module.css";

type FieldName = "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

interface FleetSnapshot {
  id: "ev" | "diesel" | "petrol";
  label: string;
  efficiency: number;
  unit: string;
  activeVehicles: number;
  onTimeRate: number;
  routeDelay: number;
  fleetHealth: number;
  activeRoutes: number;
  inTransit: number;
  co2Percent: number;
  co2Tone: "volt" | "amber";
}

const FLEET_SNAPSHOTS: FleetSnapshot[] = [
  {
    id: "ev",
    label: "Energy Efficiency",
    efficiency: 2.8,
    unit: "kWh/km",
    activeVehicles: 128,
    onTimeRate: 94,
    routeDelay: 6.2,
    fleetHealth: 98,
    activeRoutes: 24,
    inTransit: 67,
    co2Percent: -14,
    co2Tone: "volt",
  },
  {
    id: "diesel",
    label: "Fuel · Diesel",
    efficiency: 3.4,
    unit: "km/L",
    activeVehicles: 112,
    onTimeRate: 89,
    routeDelay: 8.4,
    fleetHealth: 95,
    activeRoutes: 19,
    inTransit: 54,
    co2Percent: 6,
    co2Tone: "amber",
  },
  {
    id: "petrol",
    label: "Fuel · Petrol",
    efficiency: 4.1,
    unit: "km/L",
    activeVehicles: 96,
    onTimeRate: 91,
    routeDelay: 7.1,
    fleetHealth: 96,
    activeRoutes: 21,
    inTransit: 49,
    co2Percent: 9,
    co2Tone: "amber",
  },
];

const TOTAL_VEHICLES = 156;
const RING_CIRCUMFERENCE = 113.1;
const TRANSITION_MS = 1400;

interface AnimatedMetrics {
  activeVehicles: number;
  onTimeRate: number;
  efficiency: number;
  routeDelay: number;
  fleetHealth: number;
  activeRoutes: number;
  inTransit: number;
  co2Percent: number;
}

function toAnimated(snapshot: FleetSnapshot): AnimatedMetrics {
  return {
    activeVehicles: snapshot.activeVehicles,
    onTimeRate: snapshot.onTimeRate,
    efficiency: snapshot.efficiency,
    routeDelay: snapshot.routeDelay,
    fleetHealth: snapshot.fleetHealth,
    activeRoutes: snapshot.activeRoutes,
    inTransit: snapshot.inTransit,
    co2Percent: snapshot.co2Percent,
  };
}

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

function formatSignedPercent(value: number) {
  const rounded = Math.round(value);
  if (rounded < 0) return `−${Math.abs(rounded)}%`;
  if (rounded > 0) return `+${rounded}%`;
  return "0%";
}

function validate(input: HTMLInputElement) {
  if (input.name === "password") {
    return input.value ? undefined : "Enter your password.";
  }

  if (!input.value.trim()) return "Enter your work email.";

  if (input.validity.typeMismatch) {
    return "Enter an email address like name@company.com.";
  }
}

export function LoginScreen() {
  const emailId = useId();
  const passwordId = useId();
  const organizationId = useId();
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [session, setSession] = useState<FleetSession | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [organizationSlug, setOrganizationSlug] = useState("");
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const pendingRequest = useRef(false);
  const matchedSession = useRef(false);
  const organizationInput = useRef<HTMLSelectElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState("");
  const [modeIndex, setModeIndex] = useState(0);
  const [prevModeIndex, setPrevModeIndex] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<AnimatedMetrics>(() => ({
    activeVehicles: 0,
    onTimeRate: 0,
    efficiency: 0,
    routeDelay: 0,
    fleetHealth: 0,
    activeRoutes: 0,
    inTransit: 0,
    co2Percent: 0,
  }));
  const metricsRef = useRef<AnimatedMetrics>(metrics);

  useEffect(() => {
    const controller = new AbortController();
    readSession(controller.signal).then((result) => {
      if (!controller.signal.aborted && !matchedSession.current) setSession(result);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (memberships.length) organizationInput.current?.focus();
  }, [memberships]);

  useEffect(() => {
    const target = toAnimated(FLEET_SNAPSHOTS[modeIndex]);
    const from = { ...metricsRef.current };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      const id = requestAnimationFrame(() => {
        metricsRef.current = target;
        setMetrics(target);
      });
      return () => cancelAnimationFrame(id);
    }

    const start = performance.now();
    let frame = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / TRANSITION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next: AnimatedMetrics = {
        activeVehicles: lerp(from.activeVehicles, target.activeVehicles, eased),
        onTimeRate: lerp(from.onTimeRate, target.onTimeRate, eased),
        efficiency: lerp(from.efficiency, target.efficiency, eased),
        routeDelay: lerp(from.routeDelay, target.routeDelay, eased),
        fleetHealth: lerp(from.fleetHealth, target.fleetHealth, eased),
        activeRoutes: lerp(from.activeRoutes, target.activeRoutes, eased),
        inTransit: lerp(from.inTransit, target.inTransit, eased),
        co2Percent: lerp(from.co2Percent, target.co2Percent, eased),
      };
      metricsRef.current = next;
      setMetrics(next);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [modeIndex]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setModeIndex((current) => {
        setPrevModeIndex(current);
        return (current + 1) % FLEET_SNAPSHOTS.length;
      });
    }, 5000);

    return () => window.clearInterval(interval);
  }, []);

  const currentSnapshot = FLEET_SNAPSHOTS[modeIndex];
  const prevSnapshot = prevModeIndex !== null ? FLEET_SNAPSHOTS[prevModeIndex] : null;
  const displayActiveVehicles = Math.round(metrics.activeVehicles);
  const displayOnTimeRate = Math.round(metrics.onTimeRate);
  const ringOffset = RING_CIRCUMFERENCE * (1 - metrics.onTimeRate / 100);

  function checkField(name: FieldName, input: HTMLInputElement) {
    setErrors((current) => ({ ...current, [name]: validate(input) }));
  }

  function editField(name: FieldName) {
    setStatus("");
    setMemberships([]);
    setOrganizationSlug("");
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRequest.current) return;
    const email = emailInput.current;
    const password = passwordInput.current;
    if (!email || !password) return;

    const nextErrors = { email: validate(email), password: validate(password) };
    setSubmitted(true);
    setErrors(nextErrors);
    setStatus("");

    if (nextErrors.email || nextErrors.password) {
      requestAnimationFrame(() => (nextErrors.email ? email : password).focus());
      return;
    }

    if (memberships.length && !organizationSlug) {
      setStatus("Choose an organization to continue.");
      organizationInput.current?.focus();
      return;
    }

    pendingRequest.current = true;
    matchedSession.current = true;
    setPending(true);
    try {
      const result = await signIn(email.value, password.value, organizationSlug || undefined);
      if (result.session) {
        password.value = "";
        setPasswordVisible(false);
        setSession(result.session);
        setMemberships([]);
        setOrganizationSlug("");
        setStatus("Signed in.");
        requestAnimationFrame(() => heading.current?.focus());
      } else if (result.memberships) {
        setMemberships(result.memberships);
        setStatus("Choose an organization to continue.");
      } else {
        setStatus(result.message);
      }
    } catch {
      setStatus("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      pendingRequest.current = false;
      setPending(false);
    }
  }

  async function logout() {
    if (pendingRequest.current) return;
    pendingRequest.current = true;
    setPending(true);
    setStatus("");
    try {
      if (await signOut()) {
        setSession(null);
        setSubmitted(false);
        setErrors({});
        setStatus("Signed out.");
        requestAnimationFrame(() => emailInput.current?.focus());
      } else {
        setStatus("Could not sign out. Try again.");
      }
    } catch {
      setStatus("Could not sign out. Check your connection and try again.");
    } finally {
      setPending(false);
      pendingRequest.current = false;
    }
  }

  function handleForgotPassword() {
    setStatus("Password reset is unavailable. Contact your fleet administrator for help.");
  }

  if (session) {
    return <SuperAdminDashboard session={session} onSignOut={logout} signingOut={pending} />;
  }

  return (
    <main className={styles.shell}>
      <div className={styles.context} aria-hidden="true">
        <div className={styles.fleetImage} />
        <div className={styles.atmosphere} />

        {/* Glowing route & destination pin over the aerial map */}
        <svg className={styles.mapOverlay} viewBox="0 0 800 500" fill="none" preserveAspectRatio="xMaxYMin slice">
          <path
            d="M352 248 C410 244, 438 202, 488 194 C542 186, 566 138, 626 124"
            stroke="url(#routeGlow)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="352" cy="248" r="7" fill="#fafaf7" stroke="#6c706a" strokeWidth="2.5" />
          <circle cx="352" cy="248" r="2.5" fill="#1a1c19" />
          <g transform="translate(614, 92)">
            <path
              d="M12 2C7.58 2 4 5.58 4 10c0 5.75 8 14 8 14s8-8.25 8-14c0-4.42-3.58-8-8-8z"
              fill="#c8ff29"
            />
            <circle cx="12" cy="10" r="3" fill="#17200a" />
          </g>
          <defs>
            <linearGradient id="routeGlow" x1="352" y1="248" x2="626" y2="124" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="40%" stopColor="#c8ff29" />
              <stop offset="100%" stopColor="#c8ff29" />
            </linearGradient>
          </defs>
        </svg>

        <div className={styles.contextContent}>
          <header className={styles.contextHeader}>
            <p className={styles.eyebrow}>Fleet operations</p>
            <p className={styles.display}>
              Operate a<br />smarter fleet
            </p>
            <p className={styles.pillars}>
              <span>REAL-TIME</span>
              <span className={styles.pillarSep}>/</span>
              <span>EFFICIENT</span>
              <span className={styles.pillarSep}>/</span>
              <span>PREDICTIVE</span>
            </p>
          </header>

          <div className={styles.kpiRow}>
            <div className={styles.kpiCard}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-vehicles-out`} className={`${styles.swapCardInner} ${styles.slideOutTop}`}>
                  <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none">
                    <path d="M2 5h10v8H2V5zm10 3h3.5l2.5 2.5V13h-6V8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    <circle cx="5.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                    <circle cx="14.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  <span className={styles.kpiLabel}>Active Vehicles</span>
                  <div className={styles.kpiValueRow}>
                    <span className={styles.kpiValue}>{prevSnapshot.activeVehicles}</span>
                    <span className={styles.kpiSub}>/{TOTAL_VEHICLES}</span>
                  </div>
                  <div className={styles.kpiBar}>
                    <span className={styles.kpiBarFill} style={{ width: `${Math.round((prevSnapshot.activeVehicles / TOTAL_VEHICLES) * 100)}%` }} />
                  </div>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-vehicles-in`}
                className={`${styles.swapCardInner} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none">
                  <path d="M2 5h10v8H2V5zm10 3h3.5l2.5 2.5V13h-6V8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <circle cx="5.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                  <circle cx="14.5" cy="14.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                <span className={styles.kpiLabel}>Active Vehicles</span>
                <div className={styles.kpiValueRow}>
                  <span className={styles.kpiValue}>{displayActiveVehicles}</span>
                  <span className={styles.kpiSub}>/{TOTAL_VEHICLES}</span>
                </div>
                <div className={styles.kpiBar}>
                  <span
                    className={styles.kpiBarFill}
                    style={{ width: `${Math.round((metrics.activeVehicles / TOTAL_VEHICLES) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-ontime-out`} className={`${styles.swapCardInner} ${styles.slideOutTop}`}>
                  <div className={styles.ringWrap}>
                    <svg className={styles.ringSvg} viewBox="0 0 44 44">
                      <circle className={styles.ringTrack} cx="22" cy="22" r="18" />
                      <circle className={styles.ringProgress} cx="22" cy="22" r="18" style={{ strokeDashoffset: RING_CIRCUMFERENCE * (1 - prevSnapshot.onTimeRate / 100) }} />
                    </svg>
                    <span className={styles.ringValue}>{prevSnapshot.onTimeRate}%</span>
                  </div>
                  <span className={styles.kpiLabel}>On-Time Delivery</span>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-ontime-in`}
                className={`${styles.swapCardInner} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <div className={styles.ringWrap}>
                  <svg className={styles.ringSvg} viewBox="0 0 44 44">
                    <circle className={styles.ringTrack} cx="22" cy="22" r="18" />
                    <circle
                      className={styles.ringProgress}
                      cx="22"
                      cy="22"
                      r="18"
                      style={{ strokeDashoffset: ringOffset }}
                    />
                  </svg>
                  <span className={styles.ringValue}>{displayOnTimeRate}%</span>
                </div>
                <span className={styles.kpiLabel}>On-Time Delivery</span>
              </div>
            </div>

            <div className={styles.kpiCard}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-eff-out`} className={`${styles.swapCardInner} ${styles.slideOutTop}`}>
                  <div className={styles.kpiCardTop}>
                    {prevSnapshot.id === "ev" ? (
                      <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none">
                        <path d="M11 2L4.5 11H10l-1 7 6.5-9H10l1-7z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none">
                        <path d="M4 16V5a1.5 1.5 0 011.5-1.5h5A1.5 1.5 0 0112 5v11M3 16h10M6 6.5h4v3H6v-3zM12 8h1.5a1.5 1.5 0 011.5 1.5V13a1 1 0 002 0V8.5L15 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                    <span className={styles.modeDots}>
                      {FLEET_SNAPSHOTS.map((snapshot) => (
                        <span key={snapshot.id} className={snapshot.id === prevSnapshot.id ? styles.modeDotActive : styles.modeDot} />
                      ))}
                    </span>
                  </div>
                  <div className={styles.kpiValueRow}>
                    <span className={styles.kpiValue}>{prevSnapshot.efficiency.toFixed(1)}</span>
                    <span className={styles.kpiSub}>{prevSnapshot.unit}</span>
                  </div>
                  <span className={styles.kpiLabel}>{prevSnapshot.label}</span>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-eff-in`}
                className={`${styles.swapCardInner} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <div className={styles.kpiCardTop}>
                  {currentSnapshot.id === "ev" ? (
                    <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none">
                      <path d="M11 2L4.5 11H10l-1 7 6.5-9H10l1-7z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg className={styles.kpiIcon} viewBox="0 0 20 20" fill="none">
                      <path d="M4 16V5a1.5 1.5 0 011.5-1.5h5A1.5 1.5 0 0112 5v11M3 16h10M6 6.5h4v3H6v-3zM12 8h1.5a1.5 1.5 0 011.5 1.5V13a1 1 0 002 0V8.5L15 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  <span className={styles.modeDots}>
                    {FLEET_SNAPSHOTS.map((snapshot, index) => (
                      <span
                        key={snapshot.id}
                        className={index === modeIndex ? styles.modeDotActive : styles.modeDot}
                      />
                    ))}
                  </span>
                </div>
                <div className={styles.kpiValueRow}>
                  <span className={styles.kpiValue}>{metrics.efficiency.toFixed(1)}</span>
                  <span className={styles.kpiSub}>{currentSnapshot.unit}</span>
                </div>
                <span className={styles.kpiLabel}>{currentSnapshot.label}</span>
              </div>
            </div>

            <div className={styles.kpiCard}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-delay-out`} className={`${styles.swapCardInner} ${styles.slideOutTop}`}>
                  <svg className={styles.kpiIconAmber} viewBox="0 0 20 20" fill="none">
                    <path d="M5 15v-3m4 3V9m4 6V6m4 9V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <div className={styles.kpiValueRow}>
                    <span className={styles.kpiValue}>{prevSnapshot.routeDelay.toFixed(1)}</span>
                    <span className={styles.kpiSub}>min</span>
                  </div>
                  <span className={styles.kpiLabel}>Avg. Route Delay</span>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-delay-in`}
                className={`${styles.swapCardInner} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <svg className={styles.kpiIconAmber} viewBox="0 0 20 20" fill="none">
                  <path d="M5 15v-3m4 3V9m4 6V6m4 9V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <div className={styles.kpiValueRow}>
                  <span className={styles.kpiValue}>{metrics.routeDelay.toFixed(1)}</span>
                  <span className={styles.kpiSub}>min</span>
                </div>
                <span className={styles.kpiLabel}>Avg. Route Delay</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom telemetry wave + stats */}
        <div className={styles.bottomArea}>
          <svg className={styles.waveSvg} viewBox="0 0 1000 72" fill="none" preserveAspectRatio="none">
            <path
              d="M0 46 C110 46, 175 20, 260 32 C345 44, 395 62, 470 46 C545 30, 610 18, 700 22 C790 26, 865 56, 1000 44"
              stroke="url(#telemetryWave)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="718" cy="23" r="4.5" fill="var(--cm-chroma-volt)" />
            <defs>
              <linearGradient id="telemetryWave" x1="0" y1="0" x2="1000" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="var(--cm-chroma-cyan)" stopOpacity="0.2" />
                <stop offset="28%" stopColor="var(--cm-chroma-cyan)" />
                <stop offset="52%" stopColor="var(--cm-chroma-pink)" />
                <stop offset="72%" stopColor="var(--cm-chroma-volt)" />
                <stop offset="100%" stopColor="var(--cm-chroma-cyan)" stopOpacity="0.3" />
              </linearGradient>
            </defs>
          </svg>

          <div className={styles.bottomStats}>
            <div className={styles.statSlot}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-health-out`} className={`${styles.statItem} ${styles.slideOutTop}`}>
                  <svg className={styles.statIconVolt} viewBox="0 0 20 20" fill="none">
                    <path d="M4 15v-2m4 2v-4m4 4V8m4 7V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <div>
                    <span className={styles.statLabel}>FLEET HEALTH</span>
                    <span className={styles.statValue}>{prevSnapshot.fleetHealth}%</span>
                  </div>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-health-in`}
                className={`${styles.statItem} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <svg className={styles.statIconVolt} viewBox="0 0 20 20" fill="none">
                  <path d="M4 15v-2m4 2v-4m4 4V8m4 7V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <div>
                  <span className={styles.statLabel}>FLEET HEALTH</span>
                  <span className={styles.statValue}>{Math.round(metrics.fleetHealth)}%</span>
                </div>
              </div>
            </div>

            <div className={styles.statSlot}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-routes-out`} className={`${styles.statItem} ${styles.slideOutTop}`}>
                  <svg className={styles.statIcon} viewBox="0 0 20 20" fill="none">
                    <path d="M10 17s5-4.7 5-8.5a5 5 0 10-10 0C5 12.3 10 17 10 17z" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="10" cy="8.5" r="1.7" fill="currentColor" />
                  </svg>
                  <div>
                    <span className={styles.statLabel}>ACTIVE ROUTES</span>
                    <span className={styles.statValue}>{prevSnapshot.activeRoutes}</span>
                  </div>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-routes-in`}
                className={`${styles.statItem} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <svg className={styles.statIcon} viewBox="0 0 20 20" fill="none">
                  <path d="M10 17s5-4.7 5-8.5a5 5 0 10-10 0C5 12.3 10 17 10 17z" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="10" cy="8.5" r="1.7" fill="currentColor" />
                </svg>
                <div>
                  <span className={styles.statLabel}>ACTIVE ROUTES</span>
                  <span className={styles.statValue}>{Math.round(metrics.activeRoutes)}</span>
                </div>
              </div>
            </div>

            <div className={styles.statSlot}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-transit-out`} className={`${styles.statItem} ${styles.slideOutTop}`}>
                  <svg className={styles.statIcon} viewBox="0 0 20 20" fill="none">
                    <path d="M16 10a6 6 0 11-1.76-4.24M16 4v3h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="10" cy="10" r="1.5" fill="currentColor" />
                  </svg>
                  <div>
                    <span className={styles.statLabel}>IN TRANSIT</span>
                    <span className={styles.statValue}>{prevSnapshot.inTransit}</span>
                  </div>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-transit-in`}
                className={`${styles.statItem} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <svg className={styles.statIcon} viewBox="0 0 20 20" fill="none">
                  <path d="M16 10a6 6 0 11-1.76-4.24M16 4v3h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="10" cy="10" r="1.5" fill="currentColor" />
                </svg>
                <div>
                  <span className={styles.statLabel}>IN TRANSIT</span>
                  <span className={styles.statValue}>{Math.round(metrics.inTransit)}</span>
                </div>
              </div>
            </div>

            <div className={styles.statSlot}>
              {prevSnapshot && (
                <div key={`${prevSnapshot.id}-co2-out`} className={`${styles.statItem} ${styles.slideOutTop}`}>
                  <svg
                    className={prevSnapshot.co2Tone === "volt" ? styles.statIconVolt : styles.statIconAmber}
                    viewBox="0 0 20 20"
                    fill="none"
                  >
                    <path d="M4 16C4 9 9 4 16 4c0 7-5 12-12 12zm0 0l7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div>
                    <span className={styles.statLabel}>CO₂ (EST.)</span>
                    <span className={styles.statValue}>{formatSignedPercent(prevSnapshot.co2Percent)}</span>
                  </div>
                </div>
              )}
              <div
                key={`${currentSnapshot.id}-co2-in`}
                className={`${styles.statItem} ${prevSnapshot ? styles.slideInBottom : ""}`}
              >
                <svg
                  className={currentSnapshot.co2Tone === "volt" ? styles.statIconVolt : styles.statIconAmber}
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path d="M4 16C4 9 9 4 16 4c0 7-5 12-12 12zm0 0l7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div>
                  <span className={styles.statLabel}>CO₂ (EST.)</span>
                  <span className={styles.statValue}>{formatSignedPercent(metrics.co2Percent)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className={styles.access} aria-labelledby="login-title">
        <div className={styles.formFrame}>
          <div className={styles.brandBlock}>
            <div className={styles.brand}>
              <BrandMark />
              <span>L&rsquo;s Fleet Ops</span>
            </div>
            <p className={styles.tagline}>
              Quiet surfaces. Powerful signals. Intelligence in motion.
            </p>
          </div>

          <header className={styles.heading}>
            <h1 id="login-title" ref={heading} tabIndex={-1}>Welcome back</h1>
          </header>

          <form className={styles.form} noValidate onSubmit={submit} aria-busy={pending}>
            {submitted && (errors.email || errors.password) && (
              <div className={styles.summary} role="alert">
                <p>Check the highlighted fields.</p>
                <ul>
                  {errors.email && <li><a href={`#${emailId}`}>Email</a></li>}
                  {errors.password && <li><a href={`#${passwordId}`}>Password</a></li>}
                </ul>
              </div>
            )}
            <div className={styles.field}>
              <label htmlFor={emailId}>Email</label>
              <div className={styles.inputWrap}>
                <svg className={styles.leadingIcon} aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <rect x="2.5" y="4.5" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M3.5 6l6.5 4.75L16.5 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <input
                  ref={emailInput}
                  id={emailId}
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter your email"
                  required
                  maxLength={254}
                  readOnly={pending}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? `${emailId}-error` : undefined}
                  onBlur={(event) => checkField("email", event.currentTarget)}
                  onChange={() => editField("email")}
                />
              </div>
              {errors.email && (
                <p id={`${emailId}-error`} className={styles.error} aria-live="polite">
                  {errors.email}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor={passwordId}>Password</label>
              <div className={styles.inputWrap}>
                <svg className={styles.leadingIcon} aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M7 9V6.5a3 3 0 016 0V9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="10" cy="13" r="1" fill="currentColor" />
                </svg>
                <input
                  ref={passwordInput}
                  id={passwordId}
                  name="password"
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter your password"
                  required
                  maxLength={1024}
                  readOnly={pending}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? `${passwordId}-error` : undefined}
                  onBlur={(event) => checkField("password", event.currentTarget)}
                  onChange={() => editField("password")}
                />
                <button
                  className={styles.visibility}
                  type="button"
                  aria-controls={passwordId}
                  aria-label={passwordVisible ? "Hide password" : "Show password"}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? (
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                      <path
                        d="M3 3l14 14M8.5 8.6a2.5 2.5 0 003.4 3.4M6.2 6.3C4.4 7.5 3.1 9.2 2.5 10c1.4 2 4.3 4.8 7.5 4.8 1.3 0 2.6-.4 3.7-1M9.5 5.2c.2 0 .3 0 .5 0 3.2 0 6.1 2.8 7.5 4.8-.5.7-1.3 1.7-2.4 2.6"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                      <path
                        d="M2.5 10c1.4-2.2 4.3-4.8 7.5-4.8s6.1 2.6 7.5 4.8c-1.4 2.2-4.3 4.8-7.5 4.8S3.9 12.2 2.5 10z"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <circle cx="10" cy="10" r="2.3" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p id={`${passwordId}-error`} className={styles.error} aria-live="polite">
                  {errors.password}
                </p>
              )}
            </div>

            {!!memberships.length && (
              <div className={styles.field}>
                <label htmlFor={organizationId}>Organization</label>
                <select className={styles.organization} ref={organizationInput} id={organizationId}
                  required disabled={pending} value={organizationSlug}
                  onChange={(event) => setOrganizationSlug(event.currentTarget.value)}>
                  <option value="">Choose an organization</option>
                  {memberships.map((membership) => (
                    <option key={membership.organization_id} value={membership.slug}>{membership.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={styles.optionsRow}>
              <button type="button" className={styles.forgot} onClick={handleForgotPassword}>
                Forgot password?
              </button>
            </div>

            <button className={styles.submit} type="submit" disabled={pending}>
              <span>{pending ? "Signing in…" : "Sign in"}</span>
              <span className={styles.submitArrow} aria-hidden="true">
                &rarr;
              </span>
            </button>

          </form>

          <div className={styles.status} role="status" aria-live="polite">
            {status}
          </div>

          <p className={styles.trustLine}>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
              <path
                d="M10 2.5L4 5v4.8c0 3.8 2.6 7 6 7.7 3.4-.7 6-3.9 6-7.7V5l-6-2.5z"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path d="M7.5 10.2l1.8 1.8 3.5-3.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Secure access with enterprise-grade protection</span>
          </p>

          <footer className={styles.cardFooter}>
            <span className={styles.footerAccess}>
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
                <rect x="3" y="7" width="10" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                <path d="M5.5 7V5.2a2.5 2.5 0 015 0V7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Fleet command access only
            </span>
            <span>&copy; 2026 L&rsquo;s Fleet Ops &middot; Liji Groups</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
