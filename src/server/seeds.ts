import { v4 as uuidv4 } from 'uuid';
import { db, Source, StoryCluster, User, AlertRule } from './db.js';
import { hashPassword } from './auth.js';

export async function seedInitialData() {
  console.log('[SEED] Checking initial PREBO database seeds...');

  // 1. Initial Sources from Section 6
  const defaultSources: Array<Omit<Source, 'id' | 'consecutive_failures' | 'created_at'>> = [
    // World
    {
      name: 'BBC World News',
      url: 'http://feeds.bbci.co.uk/news/world/rss.xml',
      type: 'rss',
      category_hint: 'world',
      trust_weight: 1.2,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'The Guardian World',
      url: 'https://www.theguardian.com/world/rss',
      type: 'rss',
      category_hint: 'world',
      trust_weight: 1.1,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'Al Jazeera English',
      url: 'https://www.aljazeera.com/xml/rss/all.xml',
      type: 'rss',
      category_hint: 'world',
      trust_weight: 1.0,
      enabled: true,
      poll_interval: 15
    },
    {
      name: 'NPR World News',
      url: 'https://feeds.npr.org/1004/rss.xml',
      type: 'rss',
      category_hint: 'world',
      trust_weight: 1.1,
      enabled: true,
      poll_interval: 15
    },
    {
      name: 'UN News Global',
      url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml',
      type: 'rss',
      category_hint: 'world',
      trust_weight: 1.3,
      enabled: true,
      poll_interval: 20
    },

    // Markets & Business
    {
      name: 'CNBC Top Stories',
      url: 'https://search.cnbc.com/rs/search/view.html?partnerId=2000&keywords=markets&feed=rss',
      type: 'rss',
      category_hint: 'markets',
      trust_weight: 1.2,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'MarketWatch Top Stories',
      url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories',
      type: 'rss',
      category_hint: 'markets',
      trust_weight: 1.2,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'Economic Times Markets',
      url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
      type: 'rss',
      category_hint: 'business',
      trust_weight: 1.0,
      enabled: true,
      poll_interval: 15
    },

    // AI
    {
      name: 'Hacker News AI Feed',
      url: 'https://hnrss.org/newest?q=AI+OR+LLM+OR+Agents',
      type: 'rss',
      category_hint: 'ai',
      trust_weight: 1.1,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'TechCrunch AI',
      url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
      type: 'rss',
      category_hint: 'ai',
      trust_weight: 1.2,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'The Verge AI',
      url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
      type: 'rss',
      category_hint: 'ai',
      trust_weight: 1.0,
      enabled: true,
      poll_interval: 15
    },
    {
      name: 'MIT Technology Review',
      url: 'https://www.technologyreview.com/feed/',
      type: 'rss',
      category_hint: 'ai',
      trust_weight: 1.3,
      enabled: true,
      poll_interval: 20
    },

    // Startups
    {
      name: 'TechCrunch Startups',
      url: 'https://techcrunch.com/category/startups/feed/',
      type: 'rss',
      category_hint: 'startups',
      trust_weight: 1.2,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'Hacker News Show HN',
      url: 'https://hnrss.org/show',
      type: 'rss',
      category_hint: 'startups',
      trust_weight: 1.0,
      enabled: true,
      poll_interval: 10
    },
    {
      name: 'Y Combinator Blog',
      url: 'https://www.ycombinator.com/blog/feed/',
      type: 'rss',
      category_hint: 'startups',
      trust_weight: 1.4,
      enabled: true,
      poll_interval: 30
    }
  ];

  if (db.sources.size === 0) {
    for (const src of defaultSources) {
      const id = uuidv4();
      db.sources.set(id, {
        ...src,
        id,
        consecutive_failures: 0,
        created_at: new Date().toISOString()
      });
    }
    console.log(`[SEED] Seeded ${defaultSources.length} verified news sources.`);
  }

  // 2. Initial Admin Demo User
  let demoUser = Array.from(db.users.values()).find(u => u.email === 'demo@prebo.news');
  if (!demoUser) {
    const userId = uuidv4();
    const passHash = await hashPassword('PreboPass2026!');
    demoUser = {
      id: userId,
      email: 'demo@prebo.news',
      password_hash: passHash,
      display_name: 'Lead Strategist',
      role: 'admin',
      phone: '+14155552678',
      phone_verified: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.users.set(userId, demoUser);

    const defaultRule: AlertRule = {
      id: userId,
      user_id: userId,
      min_importance: 8,
      categories: ['ai', 'markets', 'startups', 'business', 'world'],
      keywords: ['NVIDIA', 'LLM', 'Federal Reserve', 'Funding'],
      quiet_hours_enabled: false,
      quiet_hours_start: '22:00',
      quiet_hours_end: '07:00',
      timezone: 'America/New_York',
      email_enabled: true,
      whatsapp_enabled: false,
      max_alerts_per_hour: 5,
      digest_mode: 'instant',
      updated_at: new Date().toISOString()
    };
    db.alert_rules.set(userId, defaultRule);
    console.log('[SEED] Seeded demo user: demo@prebo.news / PreboPass2026!');
  }

  // 3. Realistic Demo Story from Section 9.6: "Tuning a Server for Benchmarking"
  const benchmarkStoryId = 'story-tuning-a-server-for-benchmarking';
  if (!db.stories.has(benchmarkStoryId)) {
    const tuningStory: StoryCluster = {
      id: benchmarkStoryId,
      title: 'Tuning a Server for Benchmarking',
      dek: 'A systematic methodology for eliminating jitter, pinning interrupts, and establishing repeatable baseline performance across production Linux hosts.',
      summary: 'Accurate benchmarking requires isolating the execution environment from unpredictable operating system scheduler preemption, dynamic thermal throttling, and cross-socket memory bus contention. Standard Linux server distributions prioritize interactive responsiveness and energy savings over deterministic tail latency, which routinely skews microbenchmarks by 15% to 35% across successive iterations.',
      why_it_matters: 'Without deterministic kernel isolation and hardware state stabilization, infrastructure engineers waste millions making optimization decisions based on measurement noise rather than true architectural improvements.',
      category: 'ai',
      importance: 9,
      urgency: 'evergreen',
      sentiment: 'neutral',
      tags: ['Linux Kernel', 'Benchmarking', 'Systems Architecture', 'Latency Tuning', 'Hardware Optimization'],
      opportunity: {
        type: 'market_gap',
        idea: 'Automated bare-metal host telemetry and jitter-reduction orchestration for high-frequency distributed inference clusters.',
        confidence: 0.89
      },
      image_url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
      reference_url: 'https://lwn.net/Articles/benchmarking-tuning-guide/',
      source_ids: [],
      sources: [
        { name: 'Systems Engineering Journal', url: 'https://lwn.net/Articles/benchmarking-tuning-guide/', published_at: new Date().toISOString() },
        { name: 'Hacker News Systems Discussion', url: 'https://news.ycombinator.com/item?id=3891024', published_at: new Date().toISOString() },
        { name: 'Kernel Performance Quarterly', url: 'https://kernel.org/doc/Documentation/kernel-perftune.txt', published_at: new Date().toISOString() }
      ],
      related_links: [
        { title: 'LWN: Isolcpus, cpusets, and nohz_full in contemporary kernels', url: 'https://lwn.net/Articles/benchmarking-tuning-guide/', source: 'LWN' },
        { title: 'Brendan Gregg on Systems Performance & BPF Profiling', url: 'https://www.brendangregg.com/linuxperf.html', source: 'Brendan Gregg' },
        { title: 'Intel Architecture Optimization Manual: Volatile Frequency Scaling', url: 'https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html', source: 'Intel Tech' },
        { title: 'Cloudflare: How we tune Linux networking for 200Gbps', url: 'https://blog.cloudflare.com/how-we-tune-linux-networking/', source: 'Cloudflare Blog' }
      ],
      published_at: new Date().toISOString(),
      content_hash: 'seed-hash-tuning-benchmark',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.stories.set(benchmarkStoryId, tuningStory);

    // Seed Comments for this story
    db.story_comments.set('comm-1', {
      id: 'comm-1',
      story_id: benchmarkStoryId,
      user_id: demoUser.id,
      display_name: 'Sarah Chen, Staff SRE',
      body: 'Disabling CPU frequency governor scaling (setting `scaling_governor=performance`) cut our latency variation across 10,000 requests from 18ms down to 1.4ms immediately. Critical baseline reading.',
      created_at: new Date(Date.now() - 3600000 * 4).toISOString()
    });
    db.story_comments.set('comm-2', {
      id: 'comm-2',
      story_id: benchmarkStoryId,
      user_id: 'user-ext-2',
      display_name: 'Dmitri Pavlov',
      body: 'Be careful with transparent hugepages (THP). While it lowers TLB misses in synthetic benchmarks, background `khugepaged` memory compaction will cause catastrophic p99 tail stalls in production workloads with high allocation churn.',
      created_at: new Date(Date.now() - 3600000 * 2).toISOString()
    });

    // Seed Ratings
    db.story_ratings.set('rate-1', {
      id: 'rate-1',
      user_id: demoUser.id,
      story_id: benchmarkStoryId,
      rating: 5,
      updated_at: new Date().toISOString()
    });
    db.story_ratings.set('rate-2', {
      id: 'rate-2',
      user_id: 'user-ext-2',
      story_id: benchmarkStoryId,
      rating: 5,
      updated_at: new Date().toISOString()
    });
    db.story_ratings.set('rate-3', {
      id: 'rate-3',
      user_id: 'user-ext-3',
      story_id: benchmarkStoryId,
      rating: 4,
      updated_at: new Date().toISOString()
    });

    // Seed Likes
    db.story_likes.set('like-1', {
      id: 'like-1',
      user_id: demoUser.id,
      story_id: benchmarkStoryId,
      created_at: new Date().toISOString()
    });

    // Seed 3 Community Solutions per Section 9.6
    db.story_solutions.set('sol-1', {
      id: 'sol-1',
      story_id: benchmarkStoryId,
      user_id: 'sol-user-1',
      display_name: 'Linus Thorne',
      title: 'Kernel Bypass & Epoll Optimization',
      preview: 'Replaces standard POSIX network socket paths with AF_XDP ring buffers, achieving sub-microsecond packet ingestion directly into user-space memory.',
      body: 'To eliminate Linux network stack overhead during benchmark runs, we configure an AF_XDP zero-copy socket interface on dual 100GbE NICs. We dedicate cores 2-7 strictly to the RX/TX ring buffers and turn off interrupt moderation. This eliminates softirq context switches and guarantees deterministic throughput of 14.8M packets/sec with zero drops.',
      created_at: new Date(Date.now() - 3600000 * 8).toISOString()
    });

    db.story_solutions.set('sol-2', {
      id: 'sol-2',
      story_id: benchmarkStoryId,
      user_id: 'sol-user-2',
      display_name: 'Elena Rostova',
      title: 'Isolated CPU Pinning & IRQ Affinity',
      preview: 'Hard partitions NUMA nodes with isolcpus, binds IRQ hardware vectors to socket 0, and restricts benchmark tasks strictly to isolated non-tick cores.',
      body: 'Using the kernel boot parameter `isolcpus=managed_irq,domain,8-31 nohz_full=8-31 rcu_nocbs=8-31`, we guarantee that cores 8-31 never service OS interrupts, timer ticks, or RCU callbacks. All hardware storage and network IRQs are pinned via `/proc/irq/*/smp_affinity` strictly to cores 0-3 on NUMA node 0. Our tail latency variance dropped by 94%.',
      created_at: new Date(Date.now() - 3600000 * 5).toISOString()
    });

    db.story_solutions.set('sol-3', {
      id: 'sol-3',
      story_id: benchmarkStoryId,
      user_id: 'sol-user-3',
      display_name: 'Marcus Vance',
      title: 'Transparent HugePages Tuning & Memory Bandwidth',
      preview: 'Pre-allocates 1GB static hugepages at boot, turns off memory compaction during testing, and optimizes NUMA interleaved page allocations.',
      body: 'Rather than trusting transparent hugepages (THP) at runtime, we configure `default_hugepagesz=1G hugepagesz=1G hugepages=64` at boot time. This reduces the TLB entry pressure from 262,144 page table references down to just 64 entries, ensuring continuous 98% memory bus saturation on synthetic GEMM matrix multiplication benchmarks.',
      created_at: new Date(Date.now() - 3600000 * 3).toISOString()
    });
  }

  // 4. Seed a Realistic Story with NO IMAGE per Section 9.6 to demonstrate the blank placeholder
  const noImageStoryId = 'story-fed-liquidity-guidance-no-image';
  if (!db.stories.has(noImageStoryId)) {
    const noImageStory: StoryCluster = {
      id: noImageStoryId,
      title: 'Federal Reserve Issues New Guidance on Commercial Banking Liquidity Buffers',
      dek: 'The central bank strengthens oversight on held-to-maturity securities and mandates daily stress-testing simulations for tier-two financial institutions.',
      summary: 'Regulators released revised guidelines requiring regional lenders with assets over $50 billion to hold additional tier-1 capital reserves against unrealized portfolio losses. The framework takes effect next quarter and establishes standardized overnight discount-window testing to ensure operational liquidity during sudden deposit withdrawals.',
      why_it_matters: 'The mandate directly restricts balance-sheet leverage for regional lenders, likely increasing corporate debt borrowing costs and tightening commercial credit issuance.',
      category: 'markets',
      importance: 8,
      urgency: 'today',
      sentiment: 'negative',
      tags: ['Federal Reserve', 'Banking', 'Liquidity', 'Interest Rates', 'Treasuries'],
      opportunity: {
        type: 'regulation_shift',
        idea: 'Demand surge for automated regulatory compliance reporting and real-time collateral liquidity validation platforms.',
        confidence: 0.91
      },
      image_url: null, // Intentionally null to test blank placeholder requirement!
      reference_url: 'https://www.federalreserve.gov/newsevents/pressreleases/bcreg20261025.htm',
      source_ids: [],
      sources: [
        { name: 'Federal Reserve Press', url: 'https://www.federalreserve.gov', published_at: new Date().toISOString() },
        { name: 'CNBC Markets', url: 'https://cnbc.com', published_at: new Date().toISOString() }
      ],
      related_links: [
        { title: 'Federal Reserve Press Statement & Full Regulatory Rule Text', url: 'https://www.federalreserve.gov', source: 'Fed Release' },
        { title: 'Office of the Comptroller of the Currency Companion Guidance', url: 'https://occ.gov', source: 'OCC' }
      ],
      published_at: new Date(Date.now() - 1800000).toISOString(),
      content_hash: 'seed-hash-fed-guidance',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.stories.set(noImageStoryId, noImageStory);
  }

  // 5. Additional Realistic Story Clusters across World, Startups, Business, AI
  const additionalStories: StoryCluster[] = [
    {
      id: 'story-anthropic-deepseek-frontier-reasoning',
      title: 'Open Source Frontier Reasoning Architectures Challenge Proprietary Inference Moats',
      dek: 'New benchmark results indicate distillation and tree-search guided inference achieve parity with multi-trillion parameter proprietary models at a fraction of training expense.',
      summary: 'Independent evaluations across complex math and software synthesis benchmarks show that distilled reasoning architectures with runtime verification match frontier closed-source models. The results demonstrate that post-training test-time compute scaling laws offer asymmetric cost advantages over raw pretraining scale.',
      why_it_matters: 'Drastically lowers the capital barrier to entry for enterprises deploying domain-specific reasoning agents, undermining single-vendor AI lock-in.',
      category: 'ai',
      importance: 8,
      urgency: 'today',
      sentiment: 'positive',
      tags: ['AI Models', 'Inference', 'Open Source', 'NVIDIA', 'Compute Scaling'],
      opportunity: {
        type: 'launch',
        idea: 'Local and on-premise deployment frameworks for distilled verification-guided reasoning models in sensitive enterprise environments.',
        confidence: 0.88
      },
      image_url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80',
      reference_url: 'https://arxiv.org/abs/2401.reasoning-frontiers',
      source_ids: [],
      sources: [
        { name: 'ArXiv AI Preprints', url: 'https://arxiv.org', published_at: new Date().toISOString() },
        { name: 'TechCrunch AI', url: 'https://techcrunch.com', published_at: new Date().toISOString() }
      ],
      related_links: [
        { title: 'Original Research Paper on Test-Time Compute Scaling', url: 'https://arxiv.org', source: 'ArXiv' }
      ],
      published_at: new Date(Date.now() - 3600000).toISOString(),
      content_hash: 'seed-hash-ai-reasoning',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'story-semiconductor-foundry-capacity-expansion',
      title: 'Global Semiconductor Consortium Pledges $45 Billion for Advanced 2nm Packaging',
      dek: 'Next-generation chiplet packaging plants in Japan, Europe, and Arizona target late 2027 high-volume wafer production.',
      summary: 'An international joint venture between leading fab operators and design houses announced construction of three high-density substrate packaging facilities. The initiative aims to alleviate severe assembly bottlenecks currently delaying enterprise GPU clusters and quantum co-processors.',
      why_it_matters: 'Directly unlocks back-end silicon throughput constraints that have throttled global data center hardware deliveries for the past four quarters.',
      category: 'business',
      importance: 8,
      urgency: 'today',
      sentiment: 'positive',
      tags: ['Semiconductors', 'TSMC', 'Hardware', 'Supply Chain', 'Foundry'],
      opportunity: {
        type: 'funding',
        idea: 'Sub-tier supplier contracts for extreme cleanroom thermal management and specialized substrate handling robotics.',
        confidence: 0.85
      },
      image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      reference_url: 'https://reuters.com/technology/semiconductors-expansion-2nm',
      source_ids: [],
      sources: [
        { name: 'Financial Times Tech', url: 'https://ft.com', published_at: new Date().toISOString() },
        { name: 'Reuters Global', url: 'https://reuters.com', published_at: new Date().toISOString() }
      ],
      related_links: [
        { title: 'Semiconductor Equipment and Materials International (SEMI) Report', url: 'https://semi.org', source: 'SEMI' }
      ],
      published_at: new Date(Date.now() - 5400000).toISOString(),
      content_hash: 'seed-hash-semi-expansion',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'story-seed-startup-autonomous-energy-grids',
      title: 'GridFlow Raises $28M Series A to Deploy Autonomous Microgrid Balancers',
      dek: 'The MIT spinoff uses real-time reinforcement learning to stabilize renewable power distribution during extreme peak weather events.',
      summary: 'GridFlow closed an oversubscribed Series A led by CleanVentures to expand its edge grid controller network across five regional utility cooperatives. The software integrates battery storage assets and industrial cooling systems to shave up to 34% off high-demand peak tariffs.',
      why_it_matters: 'Highlights an accelerating investment wave into AI-native grid resilience tools as electrification strains municipal power transformers.',
      category: 'startups',
      importance: 7,
      urgency: 'today',
      sentiment: 'positive',
      tags: ['CleanTech', 'Energy', 'Startups', 'Venture Capital', 'Smart Grid'],
      opportunity: {
        type: 'funding',
        idea: 'Demand-response optimization for regional data center operators seeking utility tariff discount agreements.',
        confidence: 0.92
      },
      image_url: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=80',
      reference_url: 'https://techcrunch.com/startups/gridflow-series-a',
      source_ids: [],
      sources: [
        { name: 'TechCrunch Startups', url: 'https://techcrunch.com', published_at: new Date().toISOString() }
      ],
      related_links: [
        { title: 'CleanTech Group Quarterly Investment Roundup', url: 'https://cleantech.com', source: 'CleanTech Group' }
      ],
      published_at: new Date(Date.now() - 7200000).toISOString(),
      content_hash: 'seed-hash-gridflow',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'story-global-diplomatic-cybersecurity-accord',
      title: 'UN General Assembly Ratifies Landmark Treaty on Critical Infrastructure Cyber Defense',
      dek: 'Over 130 member nations agree to criminalize state-sponsored digital strikes against civil energy, maritime, and hospital networks.',
      summary: 'Delegates concluded two years of emergency negotiations with a binding resolution prohibiting cyber attacks on civilian hospitals, municipal water systems, and power plants during times of conflict. The agreement establishes a rapid-response attribution tribunal under the auspices of the International Court of Justice.',
      why_it_matters: 'Establishes clear international accountability standards for state actors and imposes unprecedented sanctions mechanisms for infrastructure breaches.',
      category: 'world',
      importance: 8,
      urgency: 'today',
      sentiment: 'positive',
      tags: ['United Nations', 'Cybersecurity', 'Geopolitics', 'International Law'],
      opportunity: {
        type: 'regulation_shift',
        idea: 'Mandatory sovereign verification tooling for critical infrastructure telemetry and supply chain integrity audits.',
        confidence: 0.86
      },
      image_url: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=1200&q=80',
      reference_url: 'https://news.un.org/en/story/2026/10/cyber-accord',
      source_ids: [],
      sources: [
        { name: 'UN News', url: 'https://news.un.org', published_at: new Date().toISOString() },
        { name: 'BBC World News', url: 'https://bbc.com/news', published_at: new Date().toISOString() }
      ],
      related_links: [
        { title: 'UN General Assembly Resolution Text A/RES/81/142', url: 'https://un.org', source: 'UN Documents' }
      ],
      published_at: new Date(Date.now() - 9000000).toISOString(),
      content_hash: 'seed-hash-un-cyber',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  for (const s of additionalStories) {
    if (!db.stories.has(s.id)) {
      db.stories.set(s.id, s);
    }
  }

  db.saveToDisk();
  console.log(`[SEED] Initial seeds complete. ${db.stories.size} total story clusters ready in PREBO.`);
}
