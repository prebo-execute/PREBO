import fs from 'fs';
import path from 'path';

// Generate comprehensive master Figma SVG files with slide-by-slide layout and explicit connection lines

const DIAGRAMS_DIR = path.resolve(process.cwd(), 'public/diagrams');

if (!fs.existsSync(DIAGRAMS_DIR)) {
  fs.mkdirSync(DIAGRAMS_DIR, { recursive: true });
}

// 1. Generate PREBO Site Screens Flow with Connections (Slide by slide for the UI pages)
function generateSiteScreensFigmaSvg(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 3600 2400" width="3600" height="2400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      .bg { fill: #FBFBFA; }
      .frame-bg { fill: #FFFFFF; stroke: #2C2B28; stroke-width: 2; }
      .frame-header { fill: #181818; }
      .frame-title { font-family: 'Playfair Display', Georgia, serif; font-weight: bold; fill: #FFFFFF; font-size: 20px; }
      .frame-badge { font-family: 'IBM Plex Sans', -apple-system, sans-serif; font-size: 13px; fill: #DCD8D0; }
      .text-heading { font-family: 'Playfair Display', Georgia, serif; font-weight: bold; fill: #181818; font-size: 16px; }
      .text-body { font-family: 'IBM Plex Sans', -apple-system, sans-serif; fill: #5F5E5A; font-size: 13px; }
      .text-code { font-family: monospace; font-size: 12px; fill: #2C2B28; }
      .connector { fill: none; stroke: #2C2B28; stroke-width: 2.5; }
      .connector-dashed { fill: none; stroke: #7D5A00; stroke-width: 2; stroke-dasharray: 6 4; }
      .connector-success { fill: none; stroke: #2E7D32; stroke-width: 2.5; }
      .label-bg { fill: #F7F6F3; stroke: #DCD8D0; stroke-width: 1; rx: 4; }
      .label-text { font-family: 'IBM Plex Sans', -apple-system, sans-serif; font-size: 12px; font-weight: 600; fill: #181818; }
    </style>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#2C2B28" />
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#2E7D32" />
    </marker>
    <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#7D5A00" />
    </marker>
  </defs>

  <!-- Master Canvas Background -->
  <rect width="3600" height="2400" class="bg" />

  <!-- Canvas Header -->
  <g transform="translate(100, 80)">
    <text font-family="'Playfair Display', Georgia, serif" font-size="42" font-weight="900" fill="#181818">PREBO — Complete Site Architecture &amp; User Flow</text>
    <text font-family="'IBM Plex Sans', sans-serif" font-size="18" fill="#5F5E5A" y="40">Interactive Screen-by-Screen Map with Navigation Connections &amp; State Transitions</text>
    <rect y="65" width="3400" height="2" fill="#2C2B28" />
  </g>

  <!-- ================= ROW 1: ENTRY & AUTHENTICATION ================= -->

  <!-- Frame 1: Public Landing Page (/) -->
  <g id="frame-landing" transform="translate(100, 240)">
    <rect width="640" height="480" class="frame-bg" />
    <rect width="640" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 1: Landing Page</text>
    <text x="500" y="28" class="frame-badge">Route: /</text>
    
    <!-- Mini UI Mockup -->
    <g transform="translate(25, 65)">
      <rect width="590" height="30" fill="#FBFBFA" stroke="#DCD8D0" />
      <text x="15" y="20" font-family="'Playfair Display', serif" font-weight="900" font-size="16" fill="#181818">PREBO</text>
      <text x="440" y="20" class="text-body" font-size="11">Sign In  |  Create Account</text>
      
      <!-- Masthead -->
      <rect y="40" width="590" height="85" fill="#FFFFFF" stroke="#DCD8D0" />
      <text x="20" y="70" class="text-heading" font-size="18">The Intelligence Briefing for Decision Makers</text>
      <text x="20" y="92" class="text-body">15 Wire Services. Conservative 1-10 Rubric. 2-Minute Scan.</text>
      <rect x="20" y="102" width="130" height="18" fill="#181818" rx="2" />
      <text x="32" y="115" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="10" font-weight="600">Create Free Account</text>

      <!-- Preview Cards -->
      <text x="0" y="145" font-family="'Playfair Display', serif" font-weight="bold" font-size="13" fill="#181818">Today's Public Preview (GET /api/public/preview)</text>
      <rect y="155" width="285" height="75" fill="#FBFBFA" stroke="#DCD8D0" />
      <text x="10" y="175" class="text-heading" font-size="12">Federal Reserve Liquidity Buffers</text>
      <text x="10" y="193" class="text-body" font-size="11">Markets • Score 8.6 • 2h ago</text>

      <rect x="305" y="155" width="285" height="75" fill="#FBFBFA" stroke="#DCD8D0" />
      <text x="315" y="175" class="text-heading" font-size="12">Anthropic Releases Claude Sonnet 5</text>
      <text x="315" y="193" class="text-body" font-size="11">AI • Score 9.4 • 4h ago</text>

      <!-- Trust Strip & 3 Steps -->
      <rect y="245" width="590" height="40" fill="#F7F6F3" stroke="#DCD8D0" />
      <text x="15" y="270" class="text-body" font-size="11">Methodology: 1. Ingest &amp; Dedupe → 2. AI Scoring → 3. Quiet Dispatches</text>
      
      <rect y="295" width="590" height="85" fill="#FFFFFF" stroke="#DCD8D0" />
      <text x="15" y="318" class="text-heading" font-size="12">6 Core Features: Multi-Wire Ingestion • Importance Radar • Quiet Hours</text>
      <text x="15" y="340" class="text-body" font-size="11">Preview shows top 4 stories from last 24h with 160-char summary cap.</text>
      <text x="15" y="360" class="text-code" font-size="10" fill="#7D5A00">Silent Auth: Valid session automatically redirects to /dashboard</text>
    </g>
  </g>

  <!-- Frame 2: Sign In Page (/login) -->
  <g id="frame-login" transform="translate(1000, 240)">
    <rect width="520" height="480" class="frame-bg" />
    <rect width="520" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 2: Sign In</text>
    <text x="390" y="28" class="frame-badge">Route: /login</text>
    
    <g transform="translate(40, 80)">
      <text x="0" y="20" class="text-heading" font-size="20">Welcome Back</text>
      <text x="0" y="45" class="text-body">Enter credentials to access your calibrated briefing.</text>
      
      <text x="0" y="90" class="text-body" font-weight="600">Email Address</text>
      <rect y="100" width="440" height="38" fill="#FFFFFF" stroke="#2C2B28" stroke-width="1" />
      <text x="15" y="124" class="text-code">demo@prebo.news</text>

      <text x="0" y="165" class="text-body" font-weight="600">Password</text>
      <rect y="175" width="440" height="38" fill="#FFFFFF" stroke="#2C2B28" stroke-width="1" />
      <text x="15" y="199" class="text-code">••••••••••••</text>

      <rect y="235" width="440" height="40" fill="#181818" rx="2" />
      <text x="175" y="260" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="13" font-weight="600">Sign In to PREBO</text>

      <rect y="300" width="440" height="70" fill="#F7F6F3" stroke="#DCD8D0" />
      <text x="15" y="325" class="text-code" font-weight="600">Auth Engine Security:</text>
      <text x="15" y="345" class="text-body" font-size="11">Bcrypt 12 rounds • Generic error messages</text>
      <text x="15" y="360" class="text-body" font-size="11">Issues 15m Access Token + 7d Rotated Refresh Token</text>
    </g>
  </g>

  <!-- Frame 3: Register Page (/register) -->
  <g id="frame-register" transform="translate(1700, 240)">
    <rect width="520" height="480" class="frame-bg" />
    <rect width="520" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 3: Register</text>
    <text x="375" y="28" class="frame-badge">Route: /register</text>

    <g transform="translate(40, 80)">
      <text x="0" y="20" class="text-heading" font-size="20">Create Free Account</text>
      <text x="0" y="45" class="text-body">Set up your alert filters, quiet hours, and news feeds.</text>
      
      <text x="0" y="85" class="text-body" font-weight="600">Full Name</text>
      <rect y="95" width="440" height="34" fill="#FFFFFF" stroke="#DCD8D0" />
      
      <text x="0" y="150" class="text-body" font-weight="600">Work Email</text>
      <rect y="160" width="440" height="34" fill="#FFFFFF" stroke="#DCD8D0" />

      <text x="0" y="215" class="text-body" font-weight="600">Password (Min 8 chars)</text>
      <rect y="225" width="440" height="34" fill="#FFFFFF" stroke="#DCD8D0" />

      <rect y="280" width="440" height="38" fill="#181818" rx="2" />
      <text x="160" y="304" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="13" font-weight="600">Create Free Account</text>

      <text x="0" y="350" class="text-body" font-size="11">Default Rules: Min score 8 • Daily 8am digest • Quiet hours enabled</text>
    </g>
  </g>

  <!-- ================= ROW 2: CORE DASHBOARD & STORY DETAIL ================= -->

  <!-- Frame 4: Dashboard (/dashboard) -->
  <g id="frame-dashboard" transform="translate(100, 880)">
    <rect width="840" height="620" class="frame-bg" />
    <rect width="840" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 4: Main Intelligence Dashboard</text>
    <text x="680" y="28" class="frame-badge">Route: /dashboard</text>

    <!-- Mini Dashboard Layout -->
    <g transform="translate(20, 60)">
      <!-- Top Bar -->
      <rect width="800" height="32" fill="#FBFBFA" stroke="#DCD8D0" />
      <text x="15" y="21" class="text-heading" font-size="14">PREBO</text>
      <rect x="100" y="6" width="300" height="20" fill="#FFFFFF" stroke="#DCD8D0" />
      <text x="110" y="19" class="text-body" font-size="10">Search intelligence...</text>
      <text x="560" y="20" class="text-body" font-size="11">Radar | Alerts | Settings | Logout</text>

      <!-- Left Rail (Categories) -->
      <g transform="translate(0, 45)">
        <rect width="140" height="490" fill="#F7F6F3" stroke="#DCD8D0" />
        <text x="15" y="25" class="text-heading" font-size="12">Feeds</text>
        <rect x="8" y="35" width="124" height="22" fill="#181818" rx="2" />
        <text x="18" y="50" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="600">All Briefings (353)</text>
        <text x="18" y="80" class="text-body" font-size="11">World News (84)</text>
        <text x="18" y="105" class="text-body" font-size="11">Markets &amp; Econ (102)</text>
        <text x="18" y="130" class="text-body" font-size="11">AI &amp; Models (96)</text>
        <text x="18" y="155" class="text-body" font-size="11">Startups (71)</text>
        <text x="18" y="180" class="text-body" font-size="11">Opportunities (18)</text>
      </g>

      <!-- Center Feed -->
      <g transform="translate(155, 45)">
        <rect width="425" height="490" fill="#FFFFFF" stroke="#DCD8D0" />
        
        <!-- Hero Card -->
        <rect x="12" y="12" width="401" height="135" fill="#FBFBFA" stroke="#2C2B28" stroke-width="1.5" />
        <rect x="22" y="22" width="60" height="18" fill="#B71C1C" rx="2" />
        <text x="27" y="35" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="10" font-weight="bold">SCORE 9.4</text>
        <text x="90" y="35" class="text-body" font-size="10">BREAKING • 4 OUTLET CLUSTER</text>
        <text x="22" y="65" class="text-heading" font-size="14">Tuning a Server for Benchmarking &amp; Latency</text>
        <text x="22" y="85" class="text-body" font-size="10">Kernel bypass, CPU pinning, and memory page tuning for sub-ms execution.</text>
        <text x="22" y="102" class="text-code" font-size="9" fill="#2E7D32">Why it matters: Eliminates tail latency for high-frequency trading.</text>
        <text x="22" y="130" class="text-body" font-size="9">Sources: Hacker News, Phoronix, ACM, LWN • 2h ago</text>

        <!-- Standard Story Card 2 -->
        <rect x="12" y="158" width="401" height="95" fill="#FFFFFF" stroke="#DCD8D0" />
        <rect x="22" y="168" width="55" height="16" fill="#181818" rx="2" />
        <text x="27" y="180" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="9" font-weight="bold">SCORE 8.8</text>
        <text x="22" y="202" class="text-heading" font-size="12">Federal Reserve Commercial Banking Liquidity</text>
        <text x="22" y="220" class="text-body" font-size="10">New capital requirements for regional financial institutions.</text>
        <text x="22" y="240" class="text-body" font-size="9">Sources: Federal Reserve, CNBC • 3h ago</text>

        <!-- Standard Story Card 3 -->
        <rect x="12" y="265" width="401" height="95" fill="#FFFFFF" stroke="#DCD8D0" />
        <rect x="22" y="275" width="55" height="16" fill="#5F5E5A" rx="2" />
        <text x="27" y="287" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="9" font-weight="bold">SCORE 7.6</text>
        <text x="22" y="309" class="text-heading" font-size="12">DeepMind Announces AlphaFold 3 Integration</text>
        <text x="22" y="327" class="text-body" font-size="10">Open molecular modeling for pharmaceutical research.</text>
      </g>

      <!-- Right Rail (Alerts & Radar) -->
      <g transform="translate(595, 45)">
        <rect width="205" height="490" fill="#F7F6F3" stroke="#DCD8D0" />
        <text x="15" y="25" class="text-heading" font-size="12">Top Alerts Today</text>
        
        <rect x="10" y="35" width="185" height="60" fill="#FFFFFF" stroke="#DCD8D0" />
        <text x="18" y="52" class="text-heading" font-size="11">Server Tuning</text>
        <text x="18" y="68" class="text-body" font-size="9">Dispatched to Email &amp; WhatsApp</text>
        <text x="18" y="82" class="text-code" font-size="9" fill="#2E7D32">Status: Sent (ID: #alt-8492)</text>

        <text x="15" y="125" class="text-heading" font-size="12">Opportunity Radar</text>
        <rect x="10" y="135" width="185" height="75" fill="#FFFFFF" stroke="#DCD8D0" />
        <text x="18" y="152" class="text-heading" font-size="11">Kernel Profiling SaaS</text>
        <text x="18" y="168" class="text-body" font-size="9">Type: Market Gap (94% conf)</text>
        <text x="18" y="185" class="text-code" font-size="9" fill="#7D5A00">Action: Automated latency tuning</text>

        <text x="15" y="240" class="text-heading" font-size="12">Real-Time Engine</text>
        <rect x="10" y="250" width="185" height="60" fill="#FFFFFF" stroke="#DCD8D0" />
        <circle cx="25" cy="270" r="5" fill="#2E7D32" />
        <text x="36" y="274" class="text-body" font-size="10">SSE Stream Active</text>
        <text x="18" y="295" class="text-body" font-size="9">Falling back to 30s poll if dropped</text>
      </g>
    </g>
  </g>

  <!-- Frame 5: Story Detail Page (/stories/:id) -->
  <g id="frame-story" transform="translate(1080, 880)">
    <rect width="880" height="620" class="frame-bg" />
    <rect width="880" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 5: 3-Column Story Detail</text>
    <text x="680" y="28" class="frame-badge">Route: /stories/:id</text>

    <!-- 3-Column Architecture -->
    <g transform="translate(20, 60)">
      <!-- Back Link -->
      <text x="0" y="18" class="text-body" font-weight="600">&larr; Back to Briefing</text>

      <!-- Col 1: Sticky On This Page (200px) -->
      <g transform="translate(0, 30)">
        <rect width="160" height="500" fill="#F7F6F3" stroke="#DCD8D0" />
        <text x="15" y="25" class="text-heading" font-size="12">On this page</text>
        <rect x="0" y="38" width="3" height="18" fill="#181818" />
        <text x="15" y="52" class="text-body" font-weight="bold" fill="#181818">1. Title</text>
        <text x="15" y="76" class="text-body">2. Reference</text>
        <text x="15" y="100" class="text-body">3. Summary</text>
        <text x="15" y="124" class="text-body">4. Reviews &amp; Solutions</text>
        <text x="15" y="148" class="text-body">5. Related Links</text>
        <text x="15" y="200" class="text-code" font-size="9" fill="#7D5A00">IntersectionObserver active highlight</text>
        <text x="15" y="225" class="text-code" font-size="9" fill="#7D5A00">Never reloads page</text>
      </g>

      <!-- Col 2: Center Main Content (minmax 1fr) -->
      <g transform="translate(175, 30)">
        <rect width="470" height="500" fill="#FFFFFF" stroke="#DCD8D0" />
        
        <!-- #title section -->
        <g transform="translate(15, 15)">
          <text x="0" y="15" class="text-code" font-size="9" fill="#73716B">#TITLE</text>
          <text x="0" y="38" class="text-heading" font-size="16">Tuning a Server for Benchmarking</text>
          <text x="0" y="58" class="text-body" font-size="11">Published 2h ago • Sources: Hacker News, LWN, ACM</text>
          <text x="0" y="78" class="text-code" font-size="10" fill="#2E7D32">[Read Original Source ↗]</text>
        </g>

        <!-- #summary section -->
        <g transform="translate(15, 110)">
          <text x="0" y="15" class="text-code" font-size="9" fill="#73716B">#SUMMARY</text>
          <rect y="22" width="440" height="75" fill="#FBFBFA" stroke="#DCD8D0" />
          <text x="10" y="42" class="text-body" font-size="11">Summary: Detailed system analysis of Linux scheduler isolating cores,</text>
          <text x="10" y="58" class="text-body" font-size="11">disabling frequency scaling, and disabling turbo boost.</text>
          <text x="10" y="78" class="text-heading" font-size="11" fill="#B71C1C">Why It Matters: Eliminates 99th-percentile jitter in distributed benchmarks.</text>
        </g>

        <!-- #reviews & discussion section -->
        <g transform="translate(15, 230)">
          <text x="0" y="15" class="text-code" font-size="9" fill="#73716B">#REVIEWS &amp; DISCUSSION</text>
          <text x="0" y="35" class="text-body" font-size="11">Likes: 42 • Star Rating: ★★★★☆ (4.8/5) • Comments: 8</text>
          
          <!-- Solutions subsection -->
          <rect y="48" width="440" height="180" fill="#F7F6F3" stroke="#DCD8D0" />
          <text x="12" y="68" class="text-heading" font-size="12">Community Solutions (3 Approaches)</text>
          
          <!-- Solution 1 -->
          <rect x="12" y="78" width="416" height="38" fill="#FFFFFF" stroke="#DCD8D0" />
          <text x="20" y="94" class="text-body" font-weight="600" font-size="10">eBPF Tracepoint Monitor (Dr. Sarah Chen)</text>
          <text x="20" y="108" class="text-body" font-size="9">Automated kernel latency profiling with zero-overhead tracepoints.</text>

          <!-- Submit Button -->
          <rect x="12" y="125" width="180" height="28" fill="#181818" rx="2" />
          <text x="28" y="143" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="bold">Submit Your Solution &rarr;</text>
          <text x="205" y="143" class="text-body" font-size="10">Explicit click only (no auto-route)</text>
        </g>
      </g>

      <!-- Col 3: Media / Image Column (280px) -->
      <g transform="translate(660, 30)">
        <rect width="180" height="500" fill="#F7F6F3" stroke="#DCD8D0" />
        <text x="15" y="25" class="text-heading" font-size="12">Media Area</text>
        
        <!-- Story Image or Intentional Blank Placeholder -->
        <rect x="15" y="38" width="150" height="110" fill="#FFFFFF" stroke="#2C2B28" stroke-width="1" />
        <text x="35" y="90" class="text-code" font-size="10" fill="#73716B">[Extracted Image]</text>
        <text x="15" y="165" class="text-body" font-size="10">Fallback Rule:</text>
        <text x="15" y="180" class="text-body" font-size="9">When image_url is null or fails,</text>
        <text x="15" y="195" class="text-body" font-size="9">renders an intentional blank</text>
        <text x="15" y="210" class="text-body" font-size="9">bordered container.</text>
        <text x="15" y="235" class="text-code" font-size="9" fill="#B71C1C">Zero stock icons / illustrations</text>
      </g>
    </g>
  </g>

  <!-- Frame 6: Solution Submission Form (/stories/:id/submit-solution) -->
  <g id="frame-solution" transform="translate(2100, 880)">
    <rect width="520" height="620" class="frame-bg" />
    <rect width="520" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 6: Submit Solution Form</text>
    <text x="270" y="28" class="frame-badge">Route: /stories/:id/submit-solution</text>

    <g transform="translate(40, 75)">
      <text x="0" y="20" class="text-heading" font-size="16">Submit Engineering Approach</text>
      <text x="0" y="40" class="text-body">For: "Tuning a Server for Benchmarking"</text>

      <text x="0" y="80" class="text-body" font-weight="600">Approach Title</text>
      <rect y="90" width="440" height="34" fill="#FFFFFF" stroke="#DCD8D0" />
      <text x="12" y="112" class="text-body" font-size="11">e.g. Isolating CPU Cores via Grub isolcpus</text>

      <text x="0" y="145" class="text-body" font-weight="600">Executive Summary Preview</text>
      <rect y="155" width="440" height="50" fill="#FFFFFF" stroke="#DCD8D0" />

      <text x="0" y="225" class="text-body" font-weight="600">Technical Details / Code / Architecture</text>
      <rect y="235" width="440" height="140" fill="#FFFFFF" stroke="#DCD8D0" />

      <rect y="395" width="180" height="36" fill="#181818" rx="2" />
      <text x="35" y="418" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="12" font-weight="bold">Post Solution</text>
      
      <text x="0" y="460" class="text-code" font-size="10" fill="#2E7D32">Returns directly to Story Detail #reviews on post</text>
    </g>
  </g>

  <!-- ================= ROW 3: RADAR, ALERTS & SETTINGS ================= -->

  <!-- Frame 7: Opportunities Radar (/opportunities) -->
  <g id="frame-opps" transform="translate(100, 1640)">
    <rect width="600" height="560" class="frame-bg" />
    <rect width="600" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 7: Opportunity Radar</text>
    <text x="420" y="28" class="frame-badge">Route: /opportunities</text>

    <g transform="translate(30, 70)">
      <text x="0" y="20" class="text-heading" font-size="16">Startup &amp; Market Opportunities</text>
      <text x="0" y="40" class="text-body">Ranked by Confidence × Importance Score.</text>

      <!-- Opportunity 1 -->
      <rect y="60" width="540" height="95" fill="#FFFFFF" stroke="#DCD8D0" />
      <rect x="15" y="75" width="85" height="18" fill="#7D5A00" rx="2" />
      <text x="22" y="88" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="10" font-weight="bold">MARKET GAP</text>
      <text x="110" y="88" class="text-code" font-size="11">Confidence: 94% • Score: 9.2</text>
      <text x="15" y="115" class="text-heading" font-size="13">Autonomous Kernel Latency Profiler for Cloud VMs</text>
      <text x="15" y="135" class="text-body" font-size="10">Targeting high-frequency trading firms and game server hosts.</text>

      <!-- Opportunity 2 -->
      <rect y="170" width="540" height="95" fill="#FFFFFF" stroke="#DCD8D0" />
      <rect x="15" y="185" width="80" height="18" fill="#2E7D32" rx="2" />
      <text x="22" y="198" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="10" font-weight="bold">LAUNCH</text>
      <text x="105" y="198" class="text-code" font-size="11">Confidence: 89% • Score: 8.8</text>
      <text x="15" y="225" class="text-heading" font-size="13">Automated Liquidity Compliance Reporter for Regional Banks</text>
      <text x="15" y="245" class="text-body" font-size="10">Built on top of newly published Federal Reserve capital guidelines.</text>
    </g>
  </g>

  <!-- Frame 8: Alerts Manager (/alerts) -->
  <g id="frame-alerts" transform="translate(760, 1640)">
    <rect width="680" height="560" class="frame-bg" />
    <rect width="680" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 8: Alert Rules &amp; Dispatches</text>
    <text x="540" y="28" class="frame-badge">Route: /alerts</text>

    <g transform="translate(30, 70)">
      <text x="0" y="20" class="text-heading" font-size="16">Notification Rules &amp; Quiet Hours</text>
      
      <!-- Controls -->
      <g transform="translate(0, 40)">
        <text x="0" y="15" class="text-body" font-weight="600">Minimum Importance Threshold: 8 / 10</text>
        <rect y="25" width="620" height="6" fill="#DCD8D0" rx="3" />
        <rect y="25" width="496" height="6" fill="#181818" rx="3" />
        <circle cx="496" cy="28" r="8" fill="#181818" />

        <text x="0" y="65" class="text-body" font-weight="600">Channel Toggles:</text>
        <text x="0" y="85" class="text-code">[✓] Email (Resend)   [✓] WhatsApp (Twilio Sandbox)   [✓] Hourly Cap: 5</text>

        <text x="0" y="125" class="text-body" font-weight="600">Quiet Hours (Timezone Aware):</text>
        <text x="0" y="145" class="text-code">22:00 to 07:00 (America/New_York) • Held in queue until quiet hours expire</text>

        <rect y="165" width="200" height="32" fill="#181818" rx="2" />
        <text x="35" y="185" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="bold">Send Test Alert Now</text>

        <!-- Idempotency note -->
        <rect y="220" width="620" height="80" fill="#F7F6F3" stroke="#DCD8D0" />
        <text x="15" y="245" class="text-code" font-weight="600">Idempotency Guarantee:</text>
        <text x="15" y="265" class="text-body" font-size="11">Unique database index on (user_id, story_id, channel).</text>
        <text x="15" y="285" class="text-body" font-size="11">Zero duplicate alerts sent even across concurrent worker runs.</text>
      </g>
    </g>
  </g>

  <!-- Frame 9: Settings & Source Health (/settings) -->
  <g id="frame-settings" transform="translate(1500, 1640)">
    <rect width="680" height="560" class="frame-bg" />
    <rect width="680" height="44" class="frame-header" />
    <text x="20" y="28" class="frame-title">Screen 9: Settings &amp; Health</text>
    <text x="530" y="28" class="frame-badge">Route: /settings</text>

    <g transform="translate(30, 70)">
      <text x="0" y="20" class="text-heading" font-size="16">Feed Health &amp; Ingestion Telemetry</text>
      
      <!-- Source Table -->
      <g transform="translate(0, 40)">
        <rect width="620" height="28" fill="#181818" />
        <text x="15" y="19" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="600">SOURCE NAME</text>
        <text x="220" y="19" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="600">CATEGORY</text>
        <text x="360" y="19" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="600">INTERVAL</text>
        <text x="490" y="19" fill="#FFFFFF" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="600">HEALTH STATUS</text>

        <!-- Source 1 -->
        <rect y="28" width="620" height="32" fill="#FFFFFF" stroke="#DCD8D0" />
        <text x="15" y="49" class="text-body" font-size="11">Hacker News AI Feed</text>
        <text x="220" y="49" class="text-body" font-size="11">AI / Models</text>
        <text x="360" y="49" class="text-body" font-size="11">10 min</text>
        <text x="490" y="49" class="text-code" font-size="11" fill="#2E7D32">✓ Healthy (0 err)</text>

        <!-- Source 2 -->
        <rect y="60" width="620" height="32" fill="#FBFBFA" stroke="#DCD8D0" />
        <text x="15" y="81" class="text-body" font-size="11">Federal Reserve Wire</text>
        <text x="220" y="81" class="text-body" font-size="11">Markets</text>
        <text x="360" y="81" class="text-body" font-size="11">15 min</text>
        <text x="490" y="81" class="text-code" font-size="11" fill="#2E7D32">✓ Healthy (0 err)</text>

        <!-- Source 3 -->
        <rect y="92" width="620" height="32" fill="#FFFFFF" stroke="#DCD8D0" />
        <text x="15" y="113" class="text-body" font-size="11">BBC World News</text>
        <text x="220" y="113" class="text-body" font-size="11">World</text>
        <text x="360" y="113" class="text-body" font-size="11">10 min</text>
        <text x="490" y="113" class="text-code" font-size="11" fill="#2E7D32">✓ Healthy (0 err)</text>

        <!-- Policy Note -->
        <rect y="160" width="620" height="85" fill="#F7F6F3" stroke="#DCD8D0" />
        <text x="15" y="185" class="text-code" font-weight="600">Fault Isolation Policy:</text>
        <text x="15" y="205" class="text-body" font-size="11">One failed feed never halts the pipeline. After 3 consecutive timeouts,</text>
        <text x="15" y="223" class="text-body" font-size="11">a source is quarantined and flagged here with backoff.</text>
      </g>
    </g>
  </g>

  <!-- ================= EXPLICIT CONNECTION LINES & DATA LABELS ================= -->

  <!-- Connection 1: Landing Page -> Sign In (Explicit click on "Sign In") -->
  <path d="M 740 380 L 1000 380" class="connector" marker-end="url(#arrow)" />
  <rect x="790" y="355" width="160" height="26" class="label-bg" />
  <text x="800" y="372" class="label-text">Click "Sign In"</text>

  <!-- Connection 2: Landing Page -> Register (Explicit click on "Create Free Account") -->
  <path d="M 740 460 L 920 460 L 920 180 L 1700 180 L 1700 240" class="connector" marker-end="url(#arrow)" />
  <rect x="1180" y="165" width="210" height="26" class="label-bg" />
  <text x="1190" y="182" class="label-text">Click "Create Free Account"</text>

  <!-- Connection 3: Landing Page -> Dashboard (Silent Auth Check when valid JWT exists) -->
  <path d="M 420 720 L 420 880" class="connector-dashed" marker-end="url(#arrow-amber)" />
  <rect x="290" y="785" width="260" height="28" class="label-bg" stroke="#7D5A00" />
  <text x="300" y="803" class="label-text" fill="#7D5A00">Silent Auth Redirect (No Flash)</text>

  <!-- Connection 4: Login -> Dashboard (Auth Success) -->
  <path d="M 1260 720 L 1260 800 L 720 800 L 720 880" class="connector-success" marker-end="url(#arrow-green)" />
  <rect x="870" y="785" width="240" height="28" class="label-bg" stroke="#2E7D32" />
  <text x="880" y="803" class="label-text" fill="#2E7D32">Login Success (Access + Refresh JWT)</text>

  <!-- Connection 5: Register -> Dashboard (Account Created) -->
  <path d="M 1960 720 L 1960 820 L 780 820 L 780 880" class="connector-success" marker-end="url(#arrow-green)" />
  <rect x="1340" y="805" width="220" height="28" class="label-bg" stroke="#2E7D32" />
  <text x="1350" y="823" class="label-text" fill="#2E7D32">Account Created (Default Rules)</text>

  <!-- Connection 6: Dashboard -> Story Detail (Click story card) -->
  <path d="M 940 1120 L 1080 1120" class="connector" marker-end="url(#arrow)" />
  <rect x="960" y="1095" width="105" height="26" class="label-bg" />
  <text x="970" y="1112" class="label-text">Click Story</text>

  <!-- Connection 7: Story Detail -> Submit Solution Form (Click "Submit your solution") -->
  <path d="M 1960 1120 L 2100 1120" class="connector" marker-end="url(#arrow)" />
  <rect x="1980" y="1095" width="105" height="26" class="label-bg" />
  <text x="1988" y="1112" class="label-text">Click Submit</text>

  <!-- Connection 8: Submit Solution -> Story Detail (Post Success) -->
  <path d="M 2360 1500 L 2360 1560 L 1520 1560 L 1520 1500" class="connector-success" marker-end="url(#arrow-green)" />
  <rect x="1800" y="1545" width="280" height="28" class="label-bg" stroke="#2E7D32" />
  <text x="1810" y="1563" class="label-text" fill="#2E7D32">POST /api/stories/:id/solutions (Returns #reviews)</text>

  <!-- Connection 9: Dashboard -> Opportunity Radar -->
  <path d="M 380 1500 L 380 1640" class="connector" marker-end="url(#arrow)" />
  <rect x="300" y="1555" width="160" height="26" class="label-bg" />
  <text x="310" y="1572" class="label-text">Nav to /opportunities</text>

  <!-- Connection 10: Dashboard -> Alert Rules -->
  <path d="M 680 1500 L 680 1590 L 1050 1590 L 1050 1640" class="connector" marker-end="url(#arrow)" />
  <rect x="800" y="1575" width="140" height="26" class="label-bg" />
  <text x="810" y="1592" class="label-text">Nav to /alerts</text>

  <!-- Connection 11: Dashboard -> Settings -->
  <path d="M 800 1500 L 800 1610 L 1750 1610 L 1750 1640" class="connector" marker-end="url(#arrow)" />
  <rect x="1200" y="1595" width="150" height="26" class="label-bg" />
  <text x="1210" y="1612" class="label-text">Nav to /settings</text>

</svg>`;
}

// 2. Generate Master 16-Slide Presentation Deck Flow with Connections
function generateMasterPresentationFigmaSvg(): string {
  // 4 columns x 4 rows = 16 slides
  const cols = 4;
  const rows = 4;
  const slideW = 800;
  const slideH = 450;
  const gapX = 140;
  const gapY = 160;
  const startX = 100;
  const startY = 240;

  const totalW = startX * 2 + cols * slideW + (cols - 1) * gapX;
  const totalH = startY + rows * slideH + (rows - 1) * gapY + 150;

  const slidesData = [
    { id: 1, title: 'Title & Overview', type: 'Intro', desc: 'PREBO complete system blueprint from ingest to alert.', nextLabel: 'Product Goals' },
    { id: 2, title: 'Problem & Solution', type: 'Context', desc: 'Collapsing news fragmentation with a 2-minute scan.', nextLabel: 'C4 System Scope' },
    { id: 3, title: 'System Context (C4)', type: 'Architecture', desc: 'FastAPI modular monolith, 15 RSS feeds, Claude, Resend, Twilio.', nextLabel: '10m Ingestion Cron' },
    { id: 4, title: 'End-to-End Pipeline', type: 'Pipeline', desc: 'Ingest → Pre-Filter → AI Enrich → Cluster → Queue → Deliver.', nextLabel: 'Normalized Articles' },
    { id: 5, title: 'Ingest & Deduplication', type: 'Ingestion', desc: 'Token-set ratio >0.9 within 48h collapses duplicate outlet stories.', nextLabel: '8-10 Article Batches' },
    { id: 6, title: 'AI Scoring Rubric', type: 'Enrichment', desc: 'Claude Sonnet 5 conservative 1-10 scoring with $5.00 daily budget cap.', nextLabel: 'Importance >= 8' },
    { id: 7, title: 'Alert Decision Logic', type: 'Decision', desc: 'Quiet hours, timezone offset, channel toggles, max 5/hr rate limiter.', nextLabel: 'Alert Job Dispatched' },
    { id: 8, title: 'Multi-Channel Delivery', type: 'Delivery', desc: 'HTML email via Resend + E.164 WhatsApp via Twilio with idempotency.', nextLabel: 'SSE Connection' },
    { id: 9, title: 'Real-Time SSE Stream', type: 'Stream', desc: 'Push /api/stream with non-intrusive pill and 30s polling fallback.', nextLabel: 'Session Tokens' },
    { id: 10, title: 'Auth & Token Rotation', type: 'Security', desc: 'Bcrypt 12 rounds, 15m access token + single-use 7d refresh rotation.', nextLabel: 'Reader Navigation' },
    { id: 11, title: 'User Journey Map', type: 'Experience', desc: 'Discovery → Registration → Daily Briefing → Engagement.', nextLabel: 'Route Hierarchy' },
    { id: 12, title: 'Screen Map & Routes', type: 'Navigation', desc: 'Route table: / public landing, /stories/:id, /dashboard, admin health.', nextLabel: 'Detail Anatomy' },
    { id: 13, title: 'Story Detail Anatomy', type: 'Layout', desc: '3 columns: left sticky anchor nav, center content, right blank fallback.', nextLabel: 'Persistence' },
    { id: 14, title: 'MongoDB Data Model', type: 'Database', desc: '16 collections, compound indexes, zero _id leak, UUID primary keys.', nextLabel: 'Fault Tolerance' },
    { id: 15, title: 'Reliability Matrix', type: 'Resilience', desc: 'Graceful degradation: feed isolation, LLM budget fallback, retry backoff.', nextLabel: 'Roadmap & Specs' },
    { id: 16, title: 'Assumptions & Next Steps', type: 'Roadmap', desc: 'Modular monolith justification, Redis queue upgrade path, template approval.', nextLabel: 'Complete System' },
  ];

  let slidesSvg = '';
  let connectionsSvg = '';

  for (let i = 0; i < slidesData.length; i++) {
    const slide = slidesData[i];
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = startX + c * (slideW + gapX);
    const y = startY + r * (slideH + gapY);

    // Slide Box
    slidesSvg += `
    <g id="slide-frame-${slide.id}" transform="translate(${x}, ${y})">
      <rect width="${slideW}" height="${slideH}" fill="#FFFFFF" stroke="#2C2B28" stroke-width="2" rx="2" />
      <rect width="${slideW}" height="40" fill="#181818" />
      <text x="20" y="26" font-family="'Playfair Display', serif" font-weight="bold" fill="#FFFFFF" font-size="16">Frame ${slide.id}: ${slide.title}</text>
      <text x="${slideW - 120}" y="26" font-family="'IBM Plex Sans', sans-serif" fill="#DCD8D0" font-size="12">${slide.type}</text>

      <!-- Slide Body Content -->
      <g transform="translate(30, 70)">
        <text x="0" y="20" font-family="'Playfair Display', serif" font-weight="bold" font-size="22" fill="#181818">${slide.title}</text>
        <text x="0" y="48" font-family="'IBM Plex Sans', sans-serif" font-size="14" fill="#5F5E5A">${slide.desc}</text>
        
        <!-- Inner Visual Frame -->
        <rect y="70" width="${slideW - 60}" height="${slideH - 170}" fill="#FBFBFA" stroke="#DCD8D0" stroke-width="1" />
        <text x="20" y="105" font-family="'IBM Plex Sans', sans-serif" font-weight="600" font-size="13" fill="#181818">Key Mechanism &amp; Spec Focus:</text>
        <text x="20" y="135" font-family="'IBM Plex Sans', sans-serif" font-size="12" fill="#5F5E5A">• Newsroom aesthetic: Playfair Display + IBM Plex Sans + 1px hairline rules</text>
        <text x="20" y="160" font-family="'IBM Plex Sans', sans-serif" font-size="12" fill="#5F5E5A">• High-definition vector diagram with data-labeled inputs and outputs</text>
        <text x="20" y="185" font-family="'IBM Plex Sans', sans-serif" font-size="12" fill="#2E7D32">• Verified via automated test suite and live application runtime</text>
        
        <!-- Footer in slide -->
        <rect y="${slideH - 95}" width="${slideW - 60}" height="1" fill="#DCD8D0" />
        <text x="0" y="${slideH - 75}" font-family="monospace" font-size="11" fill="#73716B">PREBO Architecture Spec • Frame ${slide.id}/16 • Slide 16:9 Canvas</text>
      </g>
    </g>`;

    // Connector to next slide
    if (i < slidesData.length - 1) {
      const nextSlide = slidesData[i + 1];
      const nextR = Math.floor((i + 1) / cols);
      const nextC = (i + 1) % cols;
      const nextX = startX + nextC * (slideW + gapX);
      const nextY = startY + nextR * (slideH + gapY);

      if (r === nextR) {
        // Horizontal connection within same row
        const startConnX = x + slideW;
        const startConnY = y + slideH / 2;
        const endConnX = nextX;
        const endConnY = nextY + slideH / 2;

        connectionsSvg += `
        <path d="M ${startConnX} ${startConnY} L ${endConnX} ${endConnY}" fill="none" stroke="#2C2B28" stroke-width="2.5" marker-end="url(#arrow)" />
        <rect x="${startConnX + 15}" y="${startConnY - 14}" width="${gapX - 30}" height="24" fill="#F7F6F3" stroke="#DCD8D0" stroke-width="1" rx="3" />
        <text x="${startConnX + (gapX / 2)}" y="${startConnY + 2}" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="600" fill="#181818" text-anchor="middle">${slide.nextLabel}</text>`;
      } else {
        // Row wrap connection (End of row -> Start of next row)
        const startConnX = x + slideW / 2;
        const startConnY = y + slideH;
        const midY = y + slideH + gapY / 2;
        const endConnX = nextX + slideW / 2;
        const endConnY = nextY;

        connectionsSvg += `
        <path d="M ${startConnX} ${startConnY} L ${startConnX} ${midY} L ${endConnX} ${midY} L ${endConnX} ${endConnY}" fill="none" stroke="#2C2B28" stroke-width="2.5" marker-end="url(#arrow)" />
        <rect x="${(startConnX + endConnX) / 2 - 80}" y="${midY - 14}" width="160" height="26" fill="#F7F6F3" stroke="#DCD8D0" stroke-width="1" rx="3" />
        <text x="${(startConnX + endConnX) / 2}" y="${midY + 3}" font-family="'IBM Plex Sans', sans-serif" font-size="11" font-weight="600" fill="#181818" text-anchor="middle">${slide.nextLabel}</text>`;
      }
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#2C2B28" />
    </marker>
  </defs>

  <!-- Master Canvas Background -->
  <rect width="${totalW}" height="${totalH}" fill="#FBFBFA" />

  <!-- Canvas Header -->
  <g transform="translate(100, 80)">
    <text font-family="'Playfair Display', Georgia, serif" font-size="44" font-weight="900" fill="#181818">PREBO — 16-Slide Architecture Deck &amp; Connected Data Flow</text>
    <text font-family="'IBM Plex Sans', sans-serif" font-size="18" fill="#5F5E5A" y="42">Master FigJam Presentation Canvas: Every Slide in Sequence with Explicit Data Connectors &amp; Transitions</text>
    <rect y="70" width="${totalW - 200}" height="2" fill="#2C2B28" />
  </g>

  <!-- Connectors -->
  ${connectionsSvg}

  <!-- Slides -->
  ${slidesSvg}
</svg>`;
}

// Write the two master files
const siteScreensSvg = generateSiteScreensFigmaSvg();
fs.writeFileSync(path.join(DIAGRAMS_DIR, 'prebo_site_screens_connected.svg'), siteScreensSvg, 'utf8');

const masterDeckSvg = generateMasterPresentationFigmaSvg();
fs.writeFileSync(path.join(DIAGRAMS_DIR, 'prebo_master_figma_slides_connected.svg'), masterDeckSvg, 'utf8');

console.log('Successfully generated:');
console.log('1. /public/diagrams/prebo_site_screens_connected.svg');
console.log('2. /public/diagrams/prebo_master_figma_slides_connected.svg');
