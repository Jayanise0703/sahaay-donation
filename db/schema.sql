-- =====================================================================
-- Sahaay / Donum relief platform: MySQL 8 schema (generated)
-- Run once on an empty database:  mysql -u root -p ngo_db < db/schema.sql
-- Timestamps are stored in UTC.
-- =====================================================================
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS organizations (
  org_id      INT PRIMARY KEY,
  org_name    VARCHAR(160) NOT NULL,
  type        ENUM('NGO','Corporate Sponsor','Government') NOT NULL,
  country     VARCHAR(60) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  org_id        INT NULL,
  username      VARCHAR(60) NOT NULL UNIQUE,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('Admin','Donor','Volunteer') NOT NULL,
  full_name     VARCHAR(120) NOT NULL,
  phone         VARCHAR(30) NULL,
  address       VARCHAR(255) NULL,
  active        TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME(3) NOT NULL,
  CONSTRAINT fk_users_org FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS disasters (
  disaster_id INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(160) NOT NULL,
  type        ENUM('Flood','Earthquake','Cyclone','Fire','Drought','Pandemic','Other') NOT NULL,
  region      VARCHAR(160) NOT NULL,
  summary     TEXT NULL,
  status      ENUM('Active','Closed') NOT NULL DEFAULT 'Active',
  declared_by INT NULL,
  declared_at DATETIME(3) NOT NULL,
  closed_at   DATETIME(3) NULL,
  CONSTRAINT fk_disasters_user FOREIGN KEY (declared_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS warehouses (
  warehouse_id INT PRIMARY KEY,
  org_id       INT NULL,
  name         VARCHAR(120) NOT NULL,
  location     VARCHAR(160) NOT NULL,
  capacity     DECIMAL(14,2) NOT NULL DEFAULT 0,
  manager_name VARCHAR(120) NOT NULL,
  CONSTRAINT fk_wh_org FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS campaigns (
  campaign_id   INT AUTO_INCREMENT PRIMARY KEY,
  org_id        INT NOT NULL,
  name          VARCHAR(200) NOT NULL,
  description   TEXT NOT NULL,
  target_amount DECIMAL(14,2) NOT NULL,
  raised_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  start_date    DATE NOT NULL,
  end_date      DATE NOT NULL,
  status        ENUM('Planning','Active','Completed','Cancelled') NOT NULL DEFAULT 'Planning',
  disaster_id   INT NULL,
  CONSTRAINT fk_camp_org FOREIGN KEY (org_id) REFERENCES organizations(org_id),
  CONSTRAINT fk_camp_disaster FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory (
  item_id       INT AUTO_INCREMENT PRIMARY KEY,
  warehouse_id  INT NULL,
  item_name     VARCHAR(160) NOT NULL,
  category      VARCHAR(60) NOT NULL,
  quantity      DECIMAL(14,2) NOT NULL DEFAULT 0,
  unit          VARCHAR(30) NOT NULL,
  min_threshold DECIMAL(14,2) NOT NULL DEFAULT 0,
  last_updated  DATETIME(3) NOT NULL,
  KEY idx_inv_item (item_name),
  CONSTRAINT fk_inv_wh FOREIGN KEY (warehouse_id) REFERENCES warehouses(warehouse_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS requirements (
  requirement_id    INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id       INT NULL,
  disaster_id       INT NULL,
  location          VARCHAR(200) NOT NULL,
  item_name         VARCHAR(160) NOT NULL,
  quantity_needed   DECIMAL(14,2) NOT NULL,
  quantity_fulfilled DECIMAL(14,2) NOT NULL DEFAULT 0,
  urgency           ENUM('Critical','High','Medium','Low') NOT NULL,
  status            ENUM('Pending','Partially Met','Fulfilled') NOT NULL DEFAULT 'Pending',
  description       TEXT NULL,
  created_at        DATETIME(3) NOT NULL,
  KEY idx_req_item (item_name),
  CONSTRAINT fk_req_camp FOREIGN KEY (campaign_id) REFERENCES campaigns(campaign_id) ON DELETE SET NULL,
  CONSTRAINT fk_req_disaster FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donations (
  donation_id        INT AUTO_INCREMENT PRIMARY KEY,
  donor_id           INT NOT NULL,
  campaign_id        INT NULL,
  type               ENUM('Cash','Kind') NOT NULL,
  item_name          VARCHAR(160) NULL,
  amount_or_quantity DECIMAL(14,2) NOT NULL,
  status             ENUM('Received','Allocated','Delivered') NOT NULL DEFAULT 'Received',
  notes              TEXT NULL,
  donation_date      DATETIME(3) NOT NULL,
  transaction_id     VARCHAR(40) NULL,
  KEY idx_don_donor (donor_id),
  CONSTRAINT fk_don_donor FOREIGN KEY (donor_id) REFERENCES users(user_id),
  CONSTRAINT fk_don_camp FOREIGN KEY (campaign_id) REFERENCES campaigns(campaign_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS distribution_log (
  log_id               INT AUTO_INCREMENT PRIMARY KEY,
  donation_id          INT NULL,
  requirement_id       INT NOT NULL,
  volunteer_id         INT NOT NULL,
  quantity_distributed DECIMAL(14,2) NOT NULL,
  notes                TEXT NULL,
  distributed_at       DATETIME(3) NOT NULL,
  client_uuid          VARCHAR(64) NULL UNIQUE,
  recorded_at          DATETIME(3) NULL,
  KEY idx_dist_req (requirement_id),
  KEY idx_dist_don (donation_id),
  CONSTRAINT fk_dist_don FOREIGN KEY (donation_id) REFERENCES donations(donation_id) ON DELETE SET NULL,
  CONSTRAINT fk_dist_vol FOREIGN KEY (volunteer_id) REFERENCES users(user_id)
) ENGINE=InnoDB;
