-- DATACORE AI - PostgreSQL Relational Database Schema
-- Compatible with PostgreSQL 15+ (Supabase, Render, AWS RDS) and pg-mem local testing

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  industry TEXT NOT NULL,
  business_type TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customer_requirements (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  project_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft', 'incomplete', 'submitted', 'analyzed')),
  workloads JSONB NOT NULL,
  performance_reqs JSONB NOT NULL,
  infrastructure_reqs JSONB NOT NULL,
  budget_reqs JSONB NOT NULL,
  missing_fields JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS processors (
  id SERIAL PRIMARY KEY,
  vendor TEXT NOT NULL,
  model TEXT NOT NULL UNIQUE,
  family TEXT NOT NULL,
  architecture TEXT NOT NULL,
  socket TEXT NOT NULL,
  cores INTEGER NOT NULL,
  threads INTEGER NOT NULL,
  base_clock_ghz NUMERIC(5,2) NOT NULL,
  boost_clock_ghz NUMERIC(5,2) NOT NULL,
  l3_cache_mb INTEGER NOT NULL,
  memory_type TEXT NOT NULL,
  memory_channels INTEGER NOT NULL,
  max_memory_speed_mts INTEGER NOT NULL,
  max_memory_tb NUMERIC(5,2) NOT NULL,
  pcie_gen TEXT NOT NULL,
  pcie_lanes INTEGER NOT NULL,
  tdp_watts INTEGER NOT NULL,
  perf_score_est INTEGER NOT NULL,
  workload_tags JSONB NOT NULL DEFAULT '[]',
  availability TEXT NOT NULL DEFAULT 'In Stock',
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_date TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gpus (
  id SERIAL PRIMARY KEY,
  vendor TEXT NOT NULL,
  model TEXT NOT NULL UNIQUE,
  architecture TEXT NOT NULL,
  form_factor TEXT NOT NULL,
  memory_gb INTEGER NOT NULL,
  memory_type TEXT NOT NULL,
  memory_bandwidth_tbps NUMERIC(6,2) NOT NULL,
  fp8_tflops NUMERIC(10,2) NOT NULL DEFAULT 0,
  fp16_tflops NUMERIC(10,2) NOT NULL DEFAULT 0,
  fp4_tflops NUMERIC(10,2) NOT NULL DEFAULT 0,
  fp64_tflops NUMERIC(10,2) NOT NULL DEFAULT 0,
  tdp_watts INTEGER NOT NULL,
  interconnect TEXT NOT NULL,
  max_multi_gpu INTEGER NOT NULL DEFAULT 8,
  ai_suitability_score INTEGER NOT NULL,
  workload_tags JSONB NOT NULL DEFAULT '[]',
  availability TEXT NOT NULL DEFAULT 'Available',
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_date TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS servers (
  id SERIAL PRIMARY KEY,
  vendor TEXT NOT NULL,
  model TEXT NOT NULL UNIQUE,
  form_factor TEXT NOT NULL CHECK (form_factor IN ('Rack', 'Blade', 'Modular')),
  rack_units INTEGER NOT NULL,
  socket_type TEXT NOT NULL,
  max_cpus INTEGER NOT NULL,
  max_gpus INTEGER NOT NULL,
  supported_gpu_form_factor TEXT NOT NULL,
  max_ram_tb NUMERIC(6,2) NOT NULL,
  drive_bays TEXT NOT NULL,
  network_slots TEXT NOT NULL,
  psu_watts_redundant INTEGER NOT NULL,
  cooling_type TEXT NOT NULL,
  base_chassis_usd NUMERIC(12,2) NOT NULL,
  availability TEXT NOT NULL DEFAULT 'Available',
  source_name TEXT NOT NULL,
  verified_date TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS additional_components (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('motherboard', 'ram', 'nvme_ssd', 'hdd', 'nic', 'switch', 'psu', 'cooling')),
  vendor TEXT NOT NULL,
  model TEXT NOT NULL UNIQUE,
  specs JSONB NOT NULL DEFAULT '{}',
  power_watts INTEGER NOT NULL DEFAULT 0,
  unit_price_usd NUMERIC(12,2) NOT NULL,
  source_name TEXT NOT NULL,
  verified_date TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hardware_specifications (
  id SERIAL PRIMARY KEY,
  hardware_type TEXT NOT NULL CHECK (hardware_type IN ('processor', 'gpu', 'server', 'component')),
  hardware_id INTEGER NOT NULL,
  spec_key TEXT NOT NULL,
  spec_value TEXT NOT NULL,
  unit TEXT DEFAULT '',
  classification TEXT NOT NULL DEFAULT 'verified_spec' CHECK (classification IN ('verified_spec', 'estimated_performance')),
  source_name TEXT NOT NULL,
  source_url TEXT DEFAULT '',
  verified_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS compatibility_info (
  id SERIAL PRIMARY KEY,
  server_id INTEGER NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
  processor_id INTEGER NOT NULL REFERENCES processors(id) ON DELETE CASCADE,
  gpu_id INTEGER REFERENCES gpus(id) ON DELETE CASCADE,
  max_supported_gpus INTEGER NOT NULL DEFAULT 0,
  requires_liquid_cooling BOOLEAN NOT NULL DEFAULT FALSE,
  min_psu_watts INTEGER NOT NULL DEFAULT 1600,
  notes TEXT DEFAULT '',
  verified_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS benchmark_records (
  id SERIAL PRIMARY KEY,
  hardware_type TEXT NOT NULL CHECK (hardware_type IN ('processor', 'gpu', 'server')),
  hardware_id INTEGER NOT NULL,
  suite_name TEXT NOT NULL,
  workload_name TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  metric_value NUMERIC(12,2) NOT NULL,
  metric_unit TEXT NOT NULL,
  system_config TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hardware_prices (
  id SERIAL PRIMARY KEY,
  hardware_type TEXT NOT NULL CHECK (hardware_type IN ('processor', 'gpu', 'server', 'component')),
  hardware_id INTEGER NOT NULL,
  supplier_name TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT 'Global',
  currency TEXT NOT NULL DEFAULT 'USD',
  unit_price NUMERIC(12,2) NOT NULL,
  price_type TEXT NOT NULL DEFAULT 'market_estimate' CHECK (price_type IN ('official_rcp', 'market_estimate', 'oem_quote')),
  availability TEXT NOT NULL DEFAULT 'In Stock',
  effective_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_recommendations (
  id SERIAL PRIMARY KEY,
  requirement_id INTEGER NOT NULL REFERENCES customer_requirements(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  engine_version TEXT NOT NULL DEFAULT 'datacore-engine-v2.4',
  completeness_status TEXT NOT NULL DEFAULT 'complete',
  clarifying_questions JSONB NOT NULL DEFAULT '[]',
  option_budget JSONB NOT NULL,
  option_balanced JSONB NOT NULL,
  option_high_perf JSONB NOT NULL,
  reasoning_summary TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS saved_configurations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  recommendation_id INTEGER REFERENCES ai_recommendations(id) ON DELETE SET NULL,
  tier TEXT NOT NULL CHECK (tier IN ('budget', 'balanced', 'high_performance', 'custom')),
  title TEXT NOT NULL,
  configuration JSONB NOT NULL,
  cost_breakdown JSONB NOT NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS infrastructure_proposals (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  recommendation_id INTEGER REFERENCES ai_recommendations(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  prompt_text TEXT NOT NULL,
  detected_budget_usd NUMERIC(14,2) DEFAULT 0,
  detected_currency TEXT DEFAULT 'USD',
  proposal_data JSONB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consultation_enquiries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  recommendation_id INTEGER REFERENCES ai_recommendations(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  company_name TEXT NOT NULL,
  preferred_tier TEXT DEFAULT 'balanced',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'scheduled', 'closed')),
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
