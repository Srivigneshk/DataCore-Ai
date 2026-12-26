import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, type DbClient } from '../config/db.js';
import { runMigrations } from './migrate.js';

const __filename = fileURLToPath(import.meta.url);

export async function seedDatabase(dbClient?: DbClient): Promise<void> {
  const db = dbClient ?? getDb();
  await runMigrations(db);

  // Check if processors already exist (idempotent seed)
  const existing = await db.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM processors');
  if (Number(existing.rows[0]?.cnt ?? 0) > 0) {
    return;
  }

  // 1. Seed Users (Demo Customer & Admin)
  const customerPass = await bcrypt.hash('Customer@123', 10);
  const adminPass = await bcrypt.hash('Admin@123', 10);

  const custUserRes = await db.query<{ id: number }>(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1, $2, $3, 'customer') RETURNING id`,
    ['customer@datacore.ai', customerPass, 'Aarav Mehta']
  );
  const adminUserRes = await db.query<{ id: number }>(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1, $2, $3, 'admin') RETURNING id`,
    ['admin@datacore.ai', adminPass, 'Elena Vance']
  );

  const customerUserId = custUserRes.rows[0].id;
  const adminUserId = adminUserRes.rows[0].id;

  const custProfileRes = await db.query<{ id: number }>(
    `INSERT INTO customers (user_id, company_name, industry, business_type, contact_name, contact_email, contact_phone)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [
      customerUserId,
      'NexusAI Labs Pvt Ltd',
      'Artificial Intelligence & Cloud Services',
      'Mid-Market Enterprise',
      'Aarav Mehta',
      'customer@datacore.ai',
      '+91-98201-44510',
    ]
  );
  const customerId = custProfileRes.rows[0].id;

  // 2. Seed Processors (Verified Specs with Sources & Date)
  const processorsData = [
    {
      vendor: 'Intel',
      model: 'Intel Xeon 6 6980P',
      family: 'Xeon 6 (Granite Rapids-AP)',
      architecture: 'Redwood Cove P-Core',
      socket: 'FCLGA7529',
      cores: 128,
      threads: 256,
      base_clock_ghz: 2.0,
      boost_clock_ghz: 3.9,
      l3_cache_mb: 504,
      memory_type: 'DDR5 / MRDIMM',
      memory_channels: 12,
      max_memory_speed_mts: 8800,
      max_memory_tb: 3.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 96,
      tdp_watts: 500,
      perf_score_est: 96,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'High-Performance Computing', 'Big Data Analytics', 'Enterprise Applications'],
      availability: 'In Stock (OEM Allocation)',
      source_name: 'Intel ARK Official Specification',
      source_url: 'https://www.intel.com/content/www/us/en/products/details/processors/xeon.html',
      verified_date: '2026-12-22',
      price_usd: 13955,
      price_type: 'official_rcp',
    },
    {
      vendor: 'Intel',
      model: 'Intel Xeon 6 6780E',
      family: 'Xeon 6 (Sierra Forest)',
      architecture: 'Crestmont E-Core',
      socket: 'FCLGA4710',
      cores: 144,
      threads: 144,
      base_clock_ghz: 2.2,
      boost_clock_ghz: 3.0,
      l3_cache_mb: 108,
      memory_type: 'DDR5',
      memory_channels: 8,
      max_memory_speed_mts: 6400,
      max_memory_tb: 4.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 88,
      tdp_watts: 330,
      perf_score_est: 82,
      workload_tags: ['Cloud Computing', 'Virtualization', 'Web Hosting', 'Big Data Analytics'],
      availability: 'In Stock',
      source_name: 'Intel ARK Official Specification',
      source_url: 'https://www.intel.com/content/www/us/en/products/details/processors/xeon.html',
      verified_date: '2026-12-22',
      price_usd: 9535,
      price_type: 'official_rcp',
    },
    {
      vendor: 'Intel',
      model: 'Intel Xeon Gold 6530',
      family: '5th Gen Xeon (Emerald Rapids)',
      architecture: 'Raptor Cove',
      socket: 'FCLGA4677',
      cores: 32,
      threads: 64,
      base_clock_ghz: 2.1,
      boost_clock_ghz: 4.0,
      l3_cache_mb: 160,
      memory_type: 'DDR5',
      memory_channels: 8,
      max_memory_speed_mts: 4800,
      max_memory_tb: 4.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 80,
      tdp_watts: 270,
      perf_score_est: 64,
      workload_tags: ['Enterprise Applications', 'Database Management', 'Virtualization', 'Web Hosting'],
      availability: 'In Stock',
      source_name: 'Intel ARK Official Specification',
      source_url: 'https://www.intel.com/content/www/us/en/products/details/processors/xeon.html',
      verified_date: '2026-12-22',
      price_usd: 2383,
      price_type: 'official_rcp',
    },
    {
      vendor: 'AMD',
      model: 'AMD EPYC 9965',
      family: '5th Gen EPYC (Turin Dense)',
      architecture: 'Zen 5c',
      socket: 'SP5',
      cores: 192,
      threads: 384,
      base_clock_ghz: 2.25,
      boost_clock_ghz: 3.7,
      l3_cache_mb: 384,
      memory_type: 'DDR5',
      memory_channels: 12,
      max_memory_speed_mts: 6400,
      max_memory_tb: 6.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 128,
      tdp_watts: 500,
      perf_score_est: 99,
      workload_tags: ['Cloud Computing', 'Virtualization', 'Web Hosting', 'Big Data Analytics', 'Artificial Intelligence and Machine Learning'],
      availability: 'In Stock',
      source_name: 'AMD Official Server Processor Specs',
      source_url: 'https://www.amd.com/en/products/processors/server/epyc.html',
      verified_date: '2026-12-22',
      price_usd: 11988,
      price_type: 'official_rcp',
    },
    {
      vendor: 'AMD',
      model: 'AMD EPYC 9755',
      family: '5th Gen EPYC (Turin)',
      architecture: 'Zen 5',
      socket: 'SP5',
      cores: 128,
      threads: 256,
      base_clock_ghz: 2.7,
      boost_clock_ghz: 4.1,
      l3_cache_mb: 512,
      memory_type: 'DDR5',
      memory_channels: 12,
      max_memory_speed_mts: 6400,
      max_memory_tb: 6.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 128,
      tdp_watts: 500,
      perf_score_est: 98,
      workload_tags: ['High-Performance Computing', 'Artificial Intelligence and Machine Learning', 'Database Management', 'Big Data Analytics', 'Video Rendering'],
      availability: 'In Stock',
      source_name: 'AMD Official Server Processor Specs',
      source_url: 'https://www.amd.com/en/products/processors/server/epyc.html',
      verified_date: '2026-12-22',
      price_usd: 10931,
      price_type: 'official_rcp',
    },
    {
      vendor: 'AMD',
      model: 'AMD EPYC 9555',
      family: '5th Gen EPYC (Turin)',
      architecture: 'Zen 5',
      socket: 'SP5',
      cores: 64,
      threads: 128,
      base_clock_ghz: 3.2,
      boost_clock_ghz: 4.4,
      l3_cache_mb: 256,
      memory_type: 'DDR5',
      memory_channels: 12,
      max_memory_speed_mts: 6400,
      max_memory_tb: 6.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 128,
      tdp_watts: 360,
      perf_score_est: 86,
      workload_tags: ['Database Management', 'Virtualization', 'Enterprise Applications', 'Artificial Intelligence and Machine Learning', 'Cloud Computing'],
      availability: 'In Stock',
      source_name: 'AMD Official Server Processor Specs',
      source_url: 'https://www.amd.com/en/products/processors/server/epyc.html',
      verified_date: '2026-12-22',
      price_usd: 7973,
      price_type: 'official_rcp',
    },
    {
      vendor: 'AMD',
      model: 'AMD EPYC 9355',
      family: '5th Gen EPYC (Turin)',
      architecture: 'Zen 5',
      socket: 'SP5',
      cores: 32,
      threads: 64,
      base_clock_ghz: 3.55,
      boost_clock_ghz: 4.4,
      l3_cache_mb: 256,
      memory_type: 'DDR5',
      memory_channels: 12,
      max_memory_speed_mts: 6400,
      max_memory_tb: 6.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 128,
      tdp_watts: 280,
      perf_score_est: 74,
      workload_tags: ['Database Management', 'Enterprise Applications', 'Virtualization', 'Artificial Intelligence and Machine Learning'],
      availability: 'In Stock',
      source_name: 'AMD Official Server Processor Specs',
      source_url: 'https://www.amd.com/en/products/processors/server/epyc.html',
      verified_date: '2026-12-22',
      price_usd: 3694,
      price_type: 'official_rcp',
    },
    {
      vendor: 'AMD',
      model: 'AMD EPYC 9124',
      family: '4th Gen EPYC (Genoa)',
      architecture: 'Zen 4',
      socket: 'SP5',
      cores: 16,
      threads: 32,
      base_clock_ghz: 3.0,
      boost_clock_ghz: 3.7,
      l3_cache_mb: 64,
      memory_type: 'DDR5',
      memory_channels: 12,
      max_memory_speed_mts: 4800,
      max_memory_tb: 6.0,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 128,
      tdp_watts: 200,
      perf_score_est: 52,
      workload_tags: ['Web Hosting', 'Enterprise Applications', 'Virtualization', 'Artificial Intelligence and Machine Learning'],
      availability: 'In Stock',
      source_name: 'AMD Official Server Processor Specs',
      source_url: 'https://www.amd.com/en/products/processors/server/epyc.html',
      verified_date: '2026-12-22',
      price_usd: 1083,
      price_type: 'official_rcp',
    },
    {
      vendor: 'NVIDIA',
      model: 'NVIDIA Grace CPU Superchip',
      family: 'Grace Superchip (Dual-CPU Module)',
      architecture: 'Arm Neoverse V2 (Armv9.0-A)',
      socket: 'MGX / Grace Carrier',
      cores: 144,
      threads: 144,
      base_clock_ghz: 3.1,
      boost_clock_ghz: 3.1,
      l3_cache_mb: 228,
      memory_type: 'LPDDR5X ECC (On-Module)',
      memory_channels: 32,
      max_memory_speed_mts: 8533,
      max_memory_tb: 0.96,
      pcie_gen: 'PCIe 5.0',
      pcie_lanes: 128,
      tdp_watts: 500,
      perf_score_est: 92,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'High-Performance Computing', 'Cloud Computing', 'Big Data Analytics'],
      availability: 'OEM System Integration (MGX)',
      source_name: 'NVIDIA Grace CPU Superchip Datasheet',
      source_url: 'https://www.nvidia.com/en-us/data-center/grace-cpu-superchip/',
      verified_date: '2026-12-22',
      price_usd: 12500,
      price_type: 'market_estimate',
    },
  ];

  const processorIds: Record<string, number> = {};
  for (const cpu of processorsData) {
    const res = await db.query<{ id: number }>(
      `INSERT INTO processors (
        vendor, model, family, architecture, socket, cores, threads,
        base_clock_ghz, boost_clock_ghz, l3_cache_mb, memory_type,
        memory_channels, max_memory_speed_mts, max_memory_tb, pcie_gen,
        pcie_lanes, tdp_watts, perf_score_est, workload_tags, availability,
        source_name, source_url, verified_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
      RETURNING id`,
      [
        cpu.vendor, cpu.model, cpu.family, cpu.architecture, cpu.socket,
        cpu.cores, cpu.threads, cpu.base_clock_ghz, cpu.boost_clock_ghz,
        cpu.l3_cache_mb, cpu.memory_type, cpu.memory_channels,
        cpu.max_memory_speed_mts, cpu.max_memory_tb, cpu.pcie_gen,
        cpu.pcie_lanes, cpu.tdp_watts, cpu.perf_score_est,
        JSON.stringify(cpu.workload_tags), cpu.availability,
        cpu.source_name, cpu.source_url, cpu.verified_date,
      ]
    );
    const id = res.rows[0].id;
    processorIds[cpu.model] = id;

    await db.query(
      `INSERT INTO hardware_prices (hardware_type, hardware_id, supplier_name, region, currency, unit_price, price_type, availability, effective_date)
       VALUES ('processor', $1, $2, 'Global', 'USD', $3, $4, $5, $6)`,
      [id, `${cpu.vendor} Enterprise Channel`, cpu.price_usd, cpu.price_type, cpu.availability, cpu.verified_date]
    );
  }

  // 3. Seed GPUs (Verified Specs with Sources & Date)
  const gpusData = [
    {
      vendor: 'NVIDIA',
      model: 'NVIDIA B200 SXM',
      architecture: 'Blackwell (GB100)',
      form_factor: 'SXM6',
      memory_gb: 192,
      memory_type: 'HBM3e',
      memory_bandwidth_tbps: 8.0,
      fp8_tflops: 4500,
      fp16_tflops: 2250,
      fp4_tflops: 9000,
      fp64_tflops: 40,
      tdp_watts: 1000,
      interconnect: 'NVLink 5 (1.8 TB/s)',
      max_multi_gpu: 8,
      ai_suitability_score: 100,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'High-Performance Computing', 'Big Data Analytics'],
      availability: 'Allocation / Lead-Time 8-12 Weeks',
      source_name: 'NVIDIA Blackwell Architecture Datasheet',
      source_url: 'https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/',
      verified_date: '2026-12-22',
      price_usd: 40000,
      price_type: 'market_estimate',
    },
    {
      vendor: 'NVIDIA',
      model: 'NVIDIA H200 SXM',
      architecture: 'Hopper (GH100)',
      form_factor: 'SXM5',
      memory_gb: 141,
      memory_type: 'HBM3e',
      memory_bandwidth_tbps: 4.8,
      fp8_tflops: 1979,
      fp16_tflops: 989,
      fp4_tflops: 0,
      fp64_tflops: 34,
      tdp_watts: 700,
      interconnect: 'NVLink 4 (900 GB/s)',
      max_multi_gpu: 8,
      ai_suitability_score: 96,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'High-Performance Computing', 'Big Data Analytics'],
      availability: 'In Stock (OEM HGX Systems)',
      source_name: 'NVIDIA H200 Tensor Core GPU Datasheet',
      source_url: 'https://www.nvidia.com/en-us/data-center/h200/',
      verified_date: '2026-12-22',
      price_usd: 34000,
      price_type: 'market_estimate',
    },
    {
      vendor: 'NVIDIA',
      model: 'NVIDIA H100 SXM',
      architecture: 'Hopper (GH100)',
      form_factor: 'SXM5',
      memory_gb: 80,
      memory_type: 'HBM3',
      memory_bandwidth_tbps: 3.35,
      fp8_tflops: 1979,
      fp16_tflops: 989,
      fp4_tflops: 0,
      fp64_tflops: 34,
      tdp_watts: 700,
      interconnect: 'NVLink 4 (900 GB/s)',
      max_multi_gpu: 8,
      ai_suitability_score: 91,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'High-Performance Computing', 'Video Rendering'],
      availability: 'In Stock',
      source_name: 'NVIDIA H100 Tensor Core GPU Datasheet',
      source_url: 'https://www.nvidia.com/en-us/data-center/h100/',
      verified_date: '2026-12-22',
      price_usd: 28500,
      price_type: 'market_estimate',
    },
    {
      vendor: 'NVIDIA',
      model: 'NVIDIA RTX PRO 6000 Blackwell Server Edition',
      architecture: 'Blackwell (GB202)',
      form_factor: 'PCIe Gen5',
      memory_gb: 96,
      memory_type: 'GDDR7 ECC',
      memory_bandwidth_tbps: 1.6,
      fp8_tflops: 2000,
      fp16_tflops: 1000,
      fp4_tflops: 4000,
      fp64_tflops: 1.9,
      tdp_watts: 600,
      interconnect: 'PCIe Gen5 x16',
      max_multi_gpu: 8,
      ai_suitability_score: 86,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'Video Rendering', 'Cloud Computing', 'Virtualization'],
      availability: 'In Stock',
      source_name: 'NVIDIA RTX PRO 6000 Blackwell Server Edition Datasheet',
      source_url: 'https://www.nvidia.com/en-us/data-center/rtx-pro-6000-blackwell-server-edition/',
      verified_date: '2026-12-22',
      price_usd: 8500,
      price_type: 'market_estimate',
    },
    {
      vendor: 'NVIDIA',
      model: 'NVIDIA L40S',
      architecture: 'Ada Lovelace',
      form_factor: 'PCIe Gen4',
      memory_gb: 48,
      memory_type: 'GDDR6 ECC',
      memory_bandwidth_tbps: 0.86,
      fp8_tflops: 733,
      fp16_tflops: 366,
      fp4_tflops: 0,
      fp64_tflops: 1.4,
      tdp_watts: 350,
      interconnect: 'PCIe Gen4 x16',
      max_multi_gpu: 8,
      ai_suitability_score: 76,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'Video Rendering', 'Virtualization', 'Cloud Computing'],
      availability: 'In Stock',
      source_name: 'NVIDIA L40S GPU Datasheet',
      source_url: 'https://www.nvidia.com/en-us/data-center/l40s/',
      verified_date: '2026-12-22',
      price_usd: 8200,
      price_type: 'market_estimate',
    },
    {
      vendor: 'AMD',
      model: 'AMD Instinct MI325X',
      architecture: 'CDNA 3',
      form_factor: 'OAM',
      memory_gb: 256,
      memory_type: 'HBM3E',
      memory_bandwidth_tbps: 6.0,
      fp8_tflops: 2614.9,
      fp16_tflops: 1307.4,
      fp4_tflops: 0,
      fp64_tflops: 163.4,
      tdp_watts: 1000,
      interconnect: 'AMD Infinity Fabric (8-way OAM)',
      max_multi_gpu: 8,
      ai_suitability_score: 95,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'High-Performance Computing', 'Big Data Analytics'],
      availability: 'OEM Partner Systems',
      source_name: 'AMD Instinct MI325X Official Datasheet',
      source_url: 'https://www.amd.com/en/products/accelerators/instinct/mi300/mi325x.html',
      verified_date: '2026-12-22',
      price_usd: 29500,
      price_type: 'market_estimate',
    },
    {
      vendor: 'AMD',
      model: 'AMD Instinct MI300X',
      architecture: 'CDNA 3',
      form_factor: 'OAM',
      memory_gb: 192,
      memory_type: 'HBM3',
      memory_bandwidth_tbps: 5.3,
      fp8_tflops: 2614.9,
      fp16_tflops: 1307.4,
      fp4_tflops: 0,
      fp64_tflops: 163.4,
      tdp_watts: 750,
      interconnect: 'AMD Infinity Fabric (8-way OAM)',
      max_multi_gpu: 8,
      ai_suitability_score: 90,
      workload_tags: ['Artificial Intelligence and Machine Learning', 'High-Performance Computing', 'Big Data Analytics'],
      availability: 'In Stock',
      source_name: 'AMD Instinct MI300X Official Datasheet',
      source_url: 'https://www.amd.com/en/products/accelerators/instinct/mi300/mi300x.html',
      verified_date: '2026-12-22',
      price_usd: 22000,
      price_type: 'market_estimate',
    },
  ];

  const gpuIds: Record<string, number> = {};
  for (const gpu of gpusData) {
    const res = await db.query<{ id: number }>(
      `INSERT INTO gpus (
        vendor, model, architecture, form_factor, memory_gb, memory_type,
        memory_bandwidth_tbps, fp8_tflops, fp16_tflops, fp4_tflops, fp64_tflops,
        tdp_watts, interconnect, max_multi_gpu, ai_suitability_score, workload_tags,
        availability, source_name, source_url, verified_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
      RETURNING id`,
      [
        gpu.vendor, gpu.model, gpu.architecture, gpu.form_factor, gpu.memory_gb,
        gpu.memory_type, gpu.memory_bandwidth_tbps, gpu.fp8_tflops, gpu.fp16_tflops,
        gpu.fp4_tflops, gpu.fp64_tflops, gpu.tdp_watts, gpu.interconnect,
        gpu.max_multi_gpu, gpu.ai_suitability_score, JSON.stringify(gpu.workload_tags),
        gpu.availability, gpu.source_name, gpu.source_url, gpu.verified_date,
      ]
    );
    const id = res.rows[0].id;
    gpuIds[gpu.model] = id;

    await db.query(
      `INSERT INTO hardware_prices (hardware_type, hardware_id, supplier_name, region, currency, unit_price, price_type, availability, effective_date)
       VALUES ('gpu', $1, $2, 'Global', 'USD', $3, $4, $5, $6)`,
      [id, `${gpu.vendor} Authorized AI Distributor`, gpu.price_usd, gpu.price_type, gpu.availability, gpu.verified_date]
    );
  }

  // 4. Seed Enterprise Server Platforms
  const serversData = [
    {
      vendor: 'Dell Technologies',
      model: 'Dell PowerEdge XE9680 (8-GPU AI Chassis)',
      form_factor: 'Rack',
      rack_units: 6,
      socket_type: 'FCLGA4677 / SP5',
      max_cpus: 2,
      max_gpus: 8,
      supported_gpu_form_factor: 'SXM5 / OAM',
      max_ram_tb: 4.0,
      drive_bays: '16x E3.S NVMe Gen5',
      network_slots: '8x PCIe Gen5 x16 OSFP/QSFP112 (400GbE / NDR IB)',
      psu_watts_redundant: 16800,
      cooling_type: 'High-Airflow or Direct Liquid Cooling (DLC)',
      base_chassis_usd: 28500,
      availability: 'In Stock',
      source_name: 'Dell PowerEdge XE9680 Spec Sheet',
      verified_date: '2026-12-22',
    },
    {
      vendor: 'Supermicro',
      model: 'Supermicro SYS-421GE-TNHR2 (4U PCIe GPU Server)',
      form_factor: 'Rack',
      rack_units: 4,
      socket_type: 'SP5',
      max_cpus: 2,
      max_gpus: 8,
      supported_gpu_form_factor: 'PCIe Gen5',
      max_ram_tb: 6.0,
      drive_bays: '8x 2.5" NVMe U.3 / SATA',
      network_slots: '4x PCIe Gen5 x16 LP',
      psu_watts_redundant: 6000,
      cooling_type: 'Air Cooled (Hot-Swap Heavy-Duty Fans)',
      base_chassis_usd: 8400,
      availability: 'In Stock',
      source_name: 'Supermicro GPU SuperServer Datasheet',
      verified_date: '2026-12-22',
    },
    {
      vendor: 'Supermicro',
      model: 'Supermicro AS-2125HS-TNR (2U Mainstream PCIe)',
      form_factor: 'Rack',
      rack_units: 2,
      socket_type: 'SP5',
      max_cpus: 2,
      max_gpus: 4,
      supported_gpu_form_factor: 'PCIe Gen5',
      max_ram_tb: 6.0,
      drive_bays: '12x 2.5" NVMe/SAS/SATA',
      network_slots: '2x AIOM OCP 3.0 + 4x PCIe 5.0',
      psu_watts_redundant: 2600,
      cooling_type: 'Standard Rack Air Cooling',
      base_chassis_usd: 4600,
      availability: 'In Stock',
      source_name: 'Supermicro Hyper A+ Datasheet',
      verified_date: '2026-12-22',
    },
    {
      vendor: 'HPE',
      model: 'HPE ProLiant DL380a Gen11/Gen12 (4U)',
      form_factor: 'Rack',
      rack_units: 4,
      socket_type: 'FCLGA4677 / FCLGA7529',
      max_cpus: 2,
      max_gpus: 4,
      supported_gpu_form_factor: 'PCIe Gen5',
      max_ram_tb: 8.0,
      drive_bays: '8x EDSFF E3.S NVMe',
      network_slots: '2x OCP 3.0 + 6x PCIe Gen5',
      psu_watts_redundant: 4800,
      cooling_type: 'Air Cooled / Closed-Loop Liquid Option',
      base_chassis_usd: 7200,
      availability: 'In Stock',
      source_name: 'HPE ProLiant Compute QuickSpecs',
      verified_date: '2026-12-22',
    },
    {
      vendor: 'Lenovo',
      model: 'Lenovo ThinkSystem SR650 V3 / V4 (2U Enterprise)',
      form_factor: 'Rack',
      rack_units: 2,
      socket_type: 'FCLGA4677 / FCLGA4710',
      max_cpus: 2,
      max_gpus: 3,
      supported_gpu_form_factor: 'PCIe Gen5',
      max_ram_tb: 4.0,
      drive_bays: '20x AnyBay 2.5" NVMe/SAS',
      network_slots: 'OCP 3.0 + 8x PCIe Gen5',
      psu_watts_redundant: 2400,
      cooling_type: 'Standard Rack Air Cooling',
      base_chassis_usd: 4200,
      availability: 'In Stock',
      source_name: 'Lenovo ThinkSystem Press & Datasheet',
      verified_date: '2026-12-22',
    },
    {
      vendor: 'NVIDIA / OEM',
      model: 'NVIDIA HGX B200 8-GPU Rack-Scale Baseboard System',
      form_factor: 'Rack',
      rack_units: 8,
      socket_type: 'FCLGA7529 / SP5',
      max_cpus: 2,
      max_gpus: 8,
      supported_gpu_form_factor: 'SXM6',
      max_ram_tb: 4.0,
      drive_bays: '16x E1.S / E3.S Gen5 NVMe',
      network_slots: '8x 400Gb/s InfiniBand NDR / Spectrum-X + 2x BlueField-3 DPU',
      psu_watts_redundant: 20000,
      cooling_type: 'Direct-to-Chip Liquid Cooling (DLC) Recommended',
      base_chassis_usd: 65000,
      availability: 'Allocation',
      source_name: 'NVIDIA HGX B200 Reference Architecture',
      verified_date: '2026-12-22',
    },
    {
      vendor: 'HPE',
      model: 'HPE Synergy 480 Gen11 Compute Blade Module',
      form_factor: 'Blade',
      rack_units: 10,
      socket_type: 'FCLGA4677',
      max_cpus: 2,
      max_gpus: 2,
      supported_gpu_form_factor: 'PCIe Gen5',
      max_ram_tb: 4.0,
      drive_bays: '2x M.2 NVMe + Shared Storage Pool',
      network_slots: '3x Mezzanine Gen5 (100GbE)',
      psu_watts_redundant: 15900,
      cooling_type: 'Synergy Frame Shared Air Cooling',
      base_chassis_usd: 6800,
      availability: 'In Stock',
      source_name: 'HPE Synergy 480 QuickSpecs',
      verified_date: '2026-12-22',
    },
  ];

  const serverIds: Record<string, number> = {};
  for (const srv of serversData) {
    const res = await db.query<{ id: number }>(
      `INSERT INTO servers (
        vendor, model, form_factor, rack_units, socket_type, max_cpus, max_gpus,
        supported_gpu_form_factor, max_ram_tb, drive_bays, network_slots,
        psu_watts_redundant, cooling_type, base_chassis_usd, availability,
        source_name, verified_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`,
      [
        srv.vendor, srv.model, srv.form_factor, srv.rack_units, srv.socket_type,
        srv.max_cpus, srv.max_gpus, srv.supported_gpu_form_factor, srv.max_ram_tb,
        srv.drive_bays, srv.network_slots, srv.psu_watts_redundant, srv.cooling_type,
        srv.base_chassis_usd, srv.availability, srv.source_name, srv.verified_date,
      ]
    );
    const id = res.rows[0].id;
    serverIds[srv.model] = id;

    await db.query(
      `INSERT INTO hardware_prices (hardware_type, hardware_id, supplier_name, region, currency, unit_price, price_type, availability, effective_date)
       VALUES ('server', $1, $2, 'Global', 'USD', $3, 'oem_quote', $4, $5)`,
      [id, `${srv.vendor} Enterprise Direct`, srv.base_chassis_usd, srv.availability, srv.verified_date]
    );
  }

  // 5. Seed Additional Components (Motherboards, RAM, NVMe, HDD, NICs, Switches, PSUs, Cooling)
  const componentsData = [
    {
      category: 'motherboard',
      vendor: 'Supermicro',
      model: 'Supermicro H13DSH Dual Socket SP5 Serverboard',
      specs: { socket: 'Dual SP5', dimm_slots: 24, pcie_slots: '4x PCIe 5.0 x16', form_factor: 'Proprietary E-ATX' },
      power_watts: 45,
      unit_price_usd: 1150,
      source_name: 'Supermicro Motherboard Catalog',
      verified_date: '2026-12-22',
    },
    {
      category: 'motherboard',
      vendor: 'ASUS',
      model: 'ASUS Z13PE-D16 Dual LGA4677 Xeon Serverboard',
      specs: { socket: 'Dual LGA4677', dimm_slots: 16, pcie_slots: '4x PCIe 5.0 x16', form_factor: 'EEB' },
      power_watts: 40,
      unit_price_usd: 920,
      source_name: 'ASUS Server Motherboard Specs',
      verified_date: '2026-12-22',
    },
    {
      category: 'ram',
      vendor: 'Micron',
      model: 'Micron 64GB DDR5-5600 RDIMM ECC Server Memory',
      specs: { capacity_gb: 64, speed_mts: 5600, type: 'DDR5 RDIMM ECC', ranks: '2Rx4' },
      power_watts: 8,
      unit_price_usd: 295,
      source_name: 'Micron Enterprise Memory Catalog',
      verified_date: '2026-12-22',
    },
    {
      category: 'ram',
      vendor: 'SK hynix',
      model: 'SK hynix 128GB DDR5-6400 MRDIMM ECC',
      specs: { capacity_gb: 128, speed_mts: 6400, type: 'DDR5 MRDIMM ECC', ranks: '4Rx4' },
      power_watts: 12,
      unit_price_usd: 840,
      source_name: 'SK hynix Server DRAM Specs',
      verified_date: '2026-12-22',
    },
    {
      category: 'nvme_ssd',
      vendor: 'Solidigm',
      model: 'Solidigm D7-PS1010 7.68TB PCIe 5.0 NVMe U.3 SSD',
      specs: { capacity_tb: 7.68, interface: 'PCIe 5.0 x4 NVMe', read_gbps: 14.5, dwpd: 1 },
      power_watts: 22,
      unit_price_usd: 1180,
      source_name: 'Solidigm Enterprise SSD Datasheet',
      verified_date: '2026-12-22',
    },
    {
      category: 'nvme_ssd',
      vendor: 'Samsung',
      model: 'Samsung PM9A3 3.84TB PCIe 4.0 NVMe U.3 SSD',
      specs: { capacity_tb: 3.84, interface: 'PCIe 4.0 x4 NVMe', read_gbps: 6.9, dwpd: 1 },
      power_watts: 14,
      unit_price_usd: 460,
      source_name: 'Samsung Semiconductor SSD Specs',
      verified_date: '2026-12-22',
    },
    {
      category: 'hdd',
      vendor: 'Seagate',
      model: 'Seagate Exos X24 24TB 7200RPM SATA/SAS Enterprise HDD',
      specs: { capacity_tb: 24, rpm: 7200, interface: 'SATA 6Gb/s / SAS 12Gb/s', mtbf_hrs: 2500000 },
      power_watts: 9,
      unit_price_usd: 485,
      source_name: 'Seagate Exos X24 Datasheet',
      verified_date: '2026-12-22',
    },
    {
      category: 'nic',
      vendor: 'NVIDIA',
      model: 'NVIDIA ConnectX-7 400GbE / NDR InfiniBand OSFP NIC',
      specs: { speed_gbps: 400, protocol: '400GbE / NDR InfiniBand', pcie: 'PCIe 5.0 x16' },
      power_watts: 28,
      unit_price_usd: 1650,
      source_name: 'NVIDIA Networking ConnectX-7 Specs',
      verified_date: '2026-12-22',
    },
    {
      category: 'nic',
      vendor: 'Broadcom',
      model: 'Broadcom NetXtreme-E 100GbE Dual-Port QSFP28 OCP 3.0',
      specs: { speed_gbps: 100, protocol: '100GbE / RoCEv2', pcie: 'PCIe 4.0 x16' },
      power_watts: 18,
      unit_price_usd: 540,
      source_name: 'Broadcom Ethernet Adapter Catalog',
      verified_date: '2026-12-22',
    },
    {
      category: 'switch',
      vendor: 'NVIDIA',
      model: 'NVIDIA Quantum-2 QM9700 64-Port 400Gb/s InfiniBand Switch',
      specs: { ports: 64, speed: '400Gb/s NDR', aggregate_tbps: 51.2 },
      power_watts: 1450,
      unit_price_usd: 29500,
      source_name: 'NVIDIA Quantum-2 Switch Datasheet',
      verified_date: '2026-12-22',
    },
    {
      category: 'switch',
      vendor: 'Arista',
      model: 'Arista 7060DX5-64S 64-Port 400GbE Leaf/Spine Switch',
      specs: { ports: 64, speed: '400GbE', aggregate_tbps: 25.6 },
      power_watts: 1100,
      unit_price_usd: 22400,
      source_name: 'Arista 7060X5 Datasheet',
      verified_date: '2026-12-22',
    },
    {
      category: 'psu',
      vendor: 'Delta / Schneider APC',
      model: '3000W Titanium 80+ Redundant CRPS Power Shelf / UPS Unit',
      specs: { capacity_w: 3000, efficiency: '96% 80-Plus Titanium', redundancy: 'N+1' },
      power_watts: 0,
      unit_price_usd: 950,
      source_name: 'Enterprise Power Distribution Specs',
      verified_date: '2026-12-22',
    },
    {
      category: 'cooling',
      vendor: 'Vertiv',
      model: 'Vertiv Liebert XDU Coolant Distribution Unit (DLC 100kW+)',
      specs: { capacity_kw: 100, type: 'Direct-to-Chip Liquid Cooling CDU', pue_target: 1.15 },
      power_watts: 1800,
      unit_price_usd: 24000,
      source_name: 'Vertiv Thermal Management Catalog',
      verified_date: '2026-12-22',
    },
    {
      category: 'cooling',
      vendor: 'APC / Schneider',
      model: 'InRow DX 30kW Precision Rack Air Cooling Unit',
      specs: { capacity_kw: 30, type: 'Precision In-Row Air Cooling', pue_target: 1.38 },
      power_watts: 1200,
      unit_price_usd: 9800,
      source_name: 'Schneider Electric Cooling Catalog',
      verified_date: '2026-12-22',
    },
  ];

  for (const comp of componentsData) {
    const res = await db.query<{ id: number }>(
      `INSERT INTO additional_components (category, vendor, model, specs, power_watts, unit_price_usd, source_name, verified_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [comp.category, comp.vendor, comp.model, JSON.stringify(comp.specs), comp.power_watts, comp.unit_price_usd, comp.source_name, comp.verified_date]
    );
    await db.query(
      `INSERT INTO hardware_prices (hardware_type, hardware_id, supplier_name, region, currency, unit_price, price_type, availability, effective_date)
       VALUES ('component', $1, $2, 'Global', 'USD', $3, 'market_estimate', 'In Stock', $4)`,
      [res.rows[0].id, `${comp.vendor} Enterprise`, comp.unit_price_usd, comp.verified_date]
    );
  }

  // 6. Seed Compatibility Info
  const compatEntries = [
    { server: 'NVIDIA HGX B200 8-GPU Rack-Scale Baseboard System', cpu: 'Intel Xeon 6 6980P', gpu: 'NVIDIA B200 SXM', maxGpus: 8, dlc: true, minPsu: 16000, notes: 'Validated 8x B200 NVLink 5 HGX topology; liquid cooling required for 1000W TDP GPUs.' },
    { server: 'Dell PowerEdge XE9680 (8-GPU AI Chassis)', cpu: 'AMD EPYC 9755', gpu: 'NVIDIA H200 SXM', maxGpus: 8, dlc: false, minPsu: 14000, notes: '8x H200 SXM5 NVLink 4 baseboard; high-airflow 6U or DLC.' },
    { server: 'Dell PowerEdge XE9680 (8-GPU AI Chassis)', cpu: 'AMD EPYC 9755', gpu: 'AMD Instinct MI300X', maxGpus: 8, dlc: false, minPsu: 14000, notes: '8x MI300X OAM Infinity Fabric configuration (1.536 TB total HBM3).' },
    { server: 'Dell PowerEdge XE9680 (8-GPU AI Chassis)', cpu: 'AMD EPYC 9755', gpu: 'AMD Instinct MI325X', maxGpus: 8, dlc: true, minPsu: 16000, notes: '8x MI325X OAM configuration (2 TB total HBM3E).' },
    { server: 'Supermicro SYS-421GE-TNHR2 (4U PCIe GPU Server)', cpu: 'AMD EPYC 9555', gpu: 'NVIDIA RTX PRO 6000 Blackwell Server Edition', maxGpus: 8, dlc: false, minPsu: 6000, notes: 'Up to 8x PCIe Gen5 x16 GPUs with dual SP5 Zen 5 CPUs.' },
    { server: 'Supermicro SYS-421GE-TNHR2 (4U PCIe GPU Server)', cpu: 'AMD EPYC 9355', gpu: 'NVIDIA L40S', maxGpus: 8, dlc: false, minPsu: 4800, notes: 'Cost-optimized PCIe inference & rendering node.' },
    { server: 'Supermicro AS-2125HS-TNR (2U Mainstream PCIe)', cpu: 'AMD EPYC 9124', gpu: 'NVIDIA L40S', maxGpus: 4, dlc: false, minPsu: 2600, notes: 'Entry 2U node supporting up to 4 PCIe GPUs for budget AI/VDI.' },
    { server: 'HPE ProLiant DL380a Gen11/Gen12 (4U)', cpu: 'Intel Xeon Gold 6530', gpu: 'NVIDIA RTX PRO 6000 Blackwell Server Edition', maxGpus: 4, dlc: false, minPsu: 4800, notes: 'Enterprise 4U server validated for 4x double-wide PCIe GPUs.' },
    { server: 'Lenovo ThinkSystem SR650 V3 / V4 (2U Enterprise)', cpu: 'Intel Xeon 6 6780E', gpu: 'NVIDIA L40S', maxGpus: 3, dlc: false, minPsu: 2400, notes: 'High-density cloud & virtualization chassis.' },
  ];

  for (const c of compatEntries) {
    if (serverIds[c.server] && processorIds[c.cpu] && gpuIds[c.gpu]) {
      await db.query(
        `INSERT INTO compatibility_info (server_id, processor_id, gpu_id, max_supported_gpus, requires_liquid_cooling, min_psu_watts, notes, verified_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'2026-12-22')`,
        [serverIds[c.server], processorIds[c.cpu], gpuIds[c.gpu], c.maxGpus, c.dlc, c.minPsu, c.notes]
      );
    }
  }

  // 7. Seed Verified Benchmark Records (MLPerf & SPECrate)
  const benchmarks = [
    {
      hardware_type: 'gpu',
      hardware_id: gpuIds['NVIDIA B200 SXM'],
      suite_name: 'MLPerf Training v5.0 / v5.1',
      workload_name: 'LLM Fine-Tuning / Pretraining (FP8/FP4)',
      metric_name: 'Relative Training Throughput vs H100',
      metric_value: 2.25,
      metric_unit: 'x speedup (per GPU)',
      system_config: '8x NVIDIA B200 SXM HGX',
      source_name: 'MLCommons MLPerf Training v5.0/v5.1 Results',
      source_url: 'https://mlcommons.org/benchmarks/training/',
      verified_date: '2026-12-22',
    },
    {
      hardware_type: 'gpu',
      hardware_id: gpuIds['NVIDIA H200 SXM'],
      suite_name: 'MLPerf Training v5.0',
      workload_name: 'Llama 2 70B LoRA Fine-Tuning',
      metric_name: 'Time To Train',
      metric_value: 24.5,
      metric_unit: 'minutes',
      system_config: '8x NVIDIA H200 SXM (141GB HBM3e)',
      source_name: 'MLCommons MLPerf Training v5.0',
      source_url: 'https://mlcommons.org/benchmarks/training/',
      verified_date: '2026-12-22',
    },
    {
      hardware_type: 'gpu',
      hardware_id: gpuIds['NVIDIA H100 SXM'],
      suite_name: 'MLPerf Training v4.1 / v5.0',
      workload_name: 'Llama 2 70B LoRA Fine-Tuning',
      metric_name: 'Time To Train',
      metric_value: 27.5,
      metric_unit: 'minutes',
      system_config: '8x NVIDIA H100 SXM (80GB HBM3)',
      source_name: 'MLCommons MLPerf Training v4.1/v5.0',
      source_url: 'https://mlcommons.org/benchmarks/training/',
      verified_date: '2026-12-22',
    },
    {
      hardware_type: 'gpu',
      hardware_id: gpuIds['AMD Instinct MI325X'],
      suite_name: 'MLPerf Training v5.0',
      workload_name: 'Llama 2 70B LoRA Fine-Tuning',
      metric_name: 'Time To Train',
      metric_value: 23.97,
      metric_unit: 'minutes',
      system_config: '8x AMD Instinct MI325X (256GB HBM3E)',
      source_name: 'MLCommons MLPerf Training v5.0 / AMD Official',
      source_url: 'https://mlcommons.org/benchmarks/training/',
      verified_date: '2026-12-22',
    },
    {
      hardware_type: 'gpu',
      hardware_id: gpuIds['AMD Instinct MI300X'],
      suite_name: 'MLPerf Training v5.0',
      workload_name: 'Llama 2 70B LoRA Fine-Tuning',
      metric_name: 'Relative Performance vs H100 Baseline',
      metric_value: 95.5,
      metric_unit: '% of H100 SXM baseline',
      system_config: '8x AMD Instinct MI300X (192GB HBM3)',
      source_name: 'MLCommons MLPerf Training v5.0 / AMD Official',
      source_url: 'https://mlcommons.org/benchmarks/training/',
      verified_date: '2026-12-22',
    },
    {
      hardware_type: 'processor',
      hardware_id: processorIds['AMD EPYC 9755'],
      suite_name: 'SPEC CPU 2017',
      workload_name: 'SPECrate2017_int_base (2-Socket)',
      metric_name: 'Integer Throughput Score',
      metric_value: 2450,
      metric_unit: 'SPECrate2017_int_base',
      system_config: '2x AMD EPYC 9755 (256 Total Cores), DDR5-6400',
      source_name: 'SPEC.org Published Results',
      source_url: 'https://www.spec.org/cpu2017/results/',
      verified_date: '2026-12-22',
    },
    {
      hardware_type: 'processor',
      hardware_id: processorIds['Intel Xeon 6 6980P'],
      suite_name: 'SPEC CPU 2017',
      workload_name: 'SPECrate2017_int_base (2-Socket)',
      metric_name: 'Integer Throughput Score',
      metric_value: 2290,
      metric_unit: 'SPECrate2017_int_base',
      system_config: '2x Intel Xeon 6 6980P (256 Total Cores), MRDIMM-8800',
      source_name: 'SPEC.org Published Results',
      source_url: 'https://www.spec.org/cpu2017/results/',
      verified_date: '2026-12-22',
    },
  ];

  for (const b of benchmarks) {
    await db.query(
      `INSERT INTO benchmark_records (hardware_type, hardware_id, suite_name, workload_name, metric_name, metric_value, metric_unit, system_config, source_name, source_url, verified_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [b.hardware_type, b.hardware_id, b.suite_name, b.workload_name, b.metric_name, b.metric_value, b.metric_unit, b.system_config, b.source_name, b.source_url, b.verified_date]
    );
  }

  // 8. Seed a Sample Customer Requirement & Enquiry for Admin Analytics
  const reqRes = await db.query<{ id: number }>(
    `INSERT INTO customer_requirements (customer_id, user_id, project_name, status, workloads, performance_reqs, infrastructure_reqs, budget_reqs, missing_fields)
     VALUES ($1,$2,$3,'analyzed',$4,$5,$6,$7,'[]') RETURNING id`,
    [
      customerId,
      customerUserId,
      'Nexus LLM Fine-Tuning & Inference Pod',
      JSON.stringify({
        selected: ['Artificial Intelligence and Machine Learning', 'Big Data Analytics'],
        primary: 'Artificial Intelligence and Machine Learning',
        notes: 'Training 70B LoRA and serving multimodal inference for 5,000 enterprise users',
      }),
      JSON.stringify({
        expectedUsers: 5000,
        concurrentWorkloads: 120,
        processingPowerTier: 'High (Multi-GPU AI)',
        memoryGb: 1024,
        storageTb: 60,
        networkBandwidthGbps: 200,
        expectedUptime: '99.99%',
        latencyRequirementMs: 25,
      }),
      JSON.stringify({
        dataCenterSize: 'medium',
        serverFormFactor: 'Rack',
        deploymentModel: 'on-premises',
        scalabilityHorizon: '3x growth in 24 months',
        maxRackPowerKw: 35,
        coolingAvailable: 'air',
      }),
      JSON.stringify({
        initialBudgetUsd: 180000,
        monthlyOperatingUsd: 6500,
        preferredVendors: ['NVIDIA', 'AMD'],
        expansionBudgetUsd: 80000,
        currency: 'USD',
      }),
    ]
  );

  await db.query(
    `INSERT INTO consultation_enquiries (user_id, customer_name, customer_email, company_name, preferred_tier, message, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [
      customerUserId,
      'Aarav Mehta',
      'customer@datacore.ai',
      'NexusAI Labs Pvt Ltd',
      'balanced',
      'Requesting OEM lead-time confirmation for 2x 4U PCIe Blackwell servers with 8x RTX PRO 6000 GPUs.',
      'pending',
    ]
  );

  // Keep reference to reqRes
  void reqRes;
  void adminUserId;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  seedDatabase()
    .then(() => {
      console.log('[DATACORE] Seed data populated successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[DATACORE] Seeding failed:', err);
      process.exit(1);
    });
}
