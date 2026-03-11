-- Seed: Geopolitical events across global regions
INSERT INTO geopolitical_events (title, description, source_url, source_name, latitude, longitude, country, region, category, sentiment_score, sentiment_label, severity, tension_score, event_date) VALUES

-- Europe: NATO summit
('NATO Summit Addresses Eastern Flank Security',
 'NATO leaders convene in Brussels to discuss reinforced defense posture along the eastern flank, agreeing on additional troop deployments and joint military exercises.',
 'https://reuters.com/world/europe/nato-summit-2026', 'Reuters',
 50.8503, 4.3517, 'Belgium', 'Europe', 'diplomacy',
 0.35, 'neutral', 6, 58.0, '2026-03-01T10:00:00Z'),

-- East Asia: Trade tensions
('US-China Semiconductor Export Controls Escalate',
 'Washington expands restrictions on advanced chip exports to China, prompting Beijing to announce retaliatory measures targeting rare earth mineral exports.',
 'https://ft.com/content/us-china-chips-2026', 'Financial Times',
 39.9042, 116.4074, 'China', 'East Asia', 'economy',
 -0.72, 'negative', 8, 74.5, '2026-02-28T08:00:00Z'),

-- Oceania: Climate summit
('Pacific Islands Forum Demands Accelerated Climate Action',
 'Leaders of Pacific island nations issue a joint declaration demanding industrialized countries triple climate financing commitments, citing accelerating sea-level rise threatening low-lying atolls.',
 'https://bbc.com/news/oceania-climate-forum', 'BBC News',
 -17.7134, 178.0650, 'Fiji', 'Oceania', 'environment',
 -0.30, 'negative', 5, 32.0, '2026-02-25T09:00:00Z'),

-- Middle East: Armed conflict
('Renewed Airstrikes Hit Northern Syria Amid Ceasefire Collapse',
 'Coalition and regional forces resume aerial bombardment after a two-week ceasefire breaks down, with reports of civilian casualties in Aleppo and Idlib provinces.',
 'https://aljazeera.com/news/syria-airstrikes-2026', 'Al Jazeera',
 36.2021, 37.1343, 'Syria', 'Middle East', 'conflict',
 -0.91, 'negative', 9, 89.0, '2026-03-05T14:00:00Z'),

-- Africa: Humanitarian crisis
('Drought Displaces 2 Million in Horn of Africa',
 'The UN declares a Level 3 humanitarian emergency as prolonged drought across Ethiopia, Somalia, and Kenya drives mass displacement and acute food insecurity.',
 'https://un.org/news/horn-africa-drought', 'UN News',
 9.1450, 40.4897, 'Ethiopia', 'Africa', 'humanitarian',
 -0.85, 'negative', 9, 72.0, '2026-03-02T06:00:00Z'),

-- North America: Cyber attack
('Major Ransomware Attack Disrupts US Healthcare Networks',
 'A coordinated ransomware campaign attributed to a state-linked group compromises hospital systems in 14 states, forcing emergency diversions and exposing millions of patient records.',
 'https://washingtonpost.com/technology/cyberattack-hospitals', 'Washington Post',
 38.9072, -77.0369, 'United States', 'North America', 'technology',
 -0.80, 'negative', 8, 65.0, '2026-03-04T16:00:00Z'),

-- South America: Elections
('Brazil Constitutional Referendum Triggers Mass Protests',
 'Millions take to the streets across Brazilian cities as a controversial constitutional amendment on presidential term limits heads to a national referendum.',
 'https://reuters.com/world/americas/brazil-referendum', 'Reuters',
 -15.7975, -47.8919, 'Brazil', 'South America', 'politics',
 -0.55, 'negative', 7, 61.0, '2026-02-20T12:00:00Z'),

-- South Asia: Border dispute
('India-Pakistan Border Tensions Flare in Kashmir',
 'Cross-border shelling along the Line of Control injures soldiers on both sides, prompting emergency diplomatic channels to activate amid calls for restraint.',
 'https://hindustantimes.com/india-news/kashmir-loc', 'Hindustan Times',
 34.0837, 74.7973, 'India', 'South Asia', 'conflict',
 -0.78, 'negative', 8, 81.0, '2026-03-03T05:00:00Z'),

-- Central Asia: Peace negotiations
('Uzbekistan Hosts Afghan Peace Talks with Taliban Participation',
 'Tashkent mediates a new round of intra-Afghan dialogue, bringing Taliban representatives and opposition leaders to the table with backing from the UN and regional powers.',
 'https://reuters.com/world/asia/uzbekistan-afghan-talks', 'Reuters',
 41.2995, 69.2401, 'Uzbekistan', 'Central Asia', 'diplomacy',
 0.52, 'positive', 5, 45.0, '2026-02-27T11:00:00Z'),

-- Southeast Asia: Health crisis
('H5N1 Avian Flu Outbreak Triggers Emergency in Vietnam',
 'Vietnam declares a national health emergency after a mutated H5N1 strain shows limited human-to-human transmission, with WHO deploying rapid response teams to Ho Chi Minh City.',
 'https://who.int/news/vietnam-h5n1-emergency', 'WHO',
 10.8231, 106.6297, 'Vietnam', 'Southeast Asia', 'health',
 -0.70, 'negative', 7, 54.0, '2026-03-06T07:00:00Z'),

-- Europe: Energy crisis
('EU Agrees on Emergency Gas Price Cap Amid Supply Disruptions',
 'European energy ministers reach a deal on a temporary natural gas price ceiling after pipeline sabotage in the Baltic Sea causes supply shortages across northern Europe.',
 'https://euronews.com/energy-price-cap', 'Euronews',
 50.1109, 8.6821, 'Germany', 'Europe', 'economy',
 -0.40, 'negative', 6, 52.0, '2026-03-07T09:00:00Z'),

-- Africa: Military coup
('Military Junta Seizes Power in Niger After Disputed Election',
 'Army officers detain the president and suspend the constitution following a contested presidential runoff, drawing immediate condemnation from ECOWAS and the African Union.',
 'https://bbc.com/news/africa-niger-coup', 'BBC News',
 13.5127, 2.1128, 'Niger', 'Africa', 'politics',
 -0.88, 'negative', 9, 83.0, '2026-02-22T03:00:00Z'),

-- East Asia: Diplomatic breakthrough
('Japan and South Korea Sign Historic Reconciliation Pact',
 'Tokyo and Seoul announce a landmark agreement addressing wartime grievances, including a joint economic fund and a shared security framework for the East China Sea.',
 'https://nikkei.com/japan-korea-pact', 'Nikkei Asia',
 35.6762, 139.6503, 'Japan', 'East Asia', 'diplomacy',
 0.82, 'positive', 3, 18.0, '2026-03-08T10:00:00Z'),

-- Middle East: Nuclear talks
('Iran Nuclear Negotiations Resume in Vienna with New Framework',
 'P5+1 talks resume with Iran proposing a phased enrichment freeze in exchange for sanctions relief, as IAEA reports increased stockpile levels beyond previous thresholds.',
 'https://reuters.com/world/middleeast/iran-nuclear-vienna', 'Reuters',
 48.2082, 16.3738, 'Austria', 'Middle East', 'diplomacy',
 0.20, 'neutral', 7, 68.0, '2026-03-09T13:00:00Z'),

-- North America: Immigration policy
('US-Mexico Border Agreement Establishes Joint Processing Centers',
 'The two governments unveil a bilateral framework creating shared asylum processing facilities at key border crossings, aiming to reduce unauthorized crossings by 40%.',
 'https://nytimes.com/us-mexico-border-deal', 'New York Times',
 31.6904, -106.4245, 'United States', 'North America', 'politics',
 0.45, 'positive', 4, 38.0, '2026-03-10T15:00:00Z');

-- Seed: Tension indices per region
INSERT INTO tension_indices (region, score, previous_score, change_percentage, contributing_factors, calculated_at, period) VALUES

('Europe', 55.0, 50.0, 10.0,
 '["NATO eastern flank buildup", "Energy supply disruptions", "Baltic pipeline sabotage"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('East Asia', 46.3, 52.0, -11.0,
 '["US-China chip export controls", "Japan-Korea reconciliation pact", "Taiwan Strait naval activity"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('Middle East', 78.5, 72.0, 9.0,
 '["Syria ceasefire collapse", "Iran nuclear stockpile increase", "Regional proxy conflicts"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('Africa', 77.5, 70.0, 10.7,
 '["Niger military coup", "Horn of Africa drought", "Sahel instability"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('North America', 51.5, 48.0, 7.3,
 '["Healthcare ransomware campaign", "US-Mexico border agreement", "Domestic political polarization"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('South America', 61.0, 55.0, 10.9,
 '["Brazil constitutional referendum protests", "Regional economic slowdown", "Venezuela border tensions"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('South Asia', 81.0, 75.0, 8.0,
 '["India-Pakistan LoC shelling", "Kashmir autonomy disputes", "Water-sharing disagreements"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('Central Asia', 45.0, 48.0, -6.3,
 '["Uzbekistan-hosted Afghan peace talks", "Regional water disputes de-escalation", "Economic corridor development"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('Southeast Asia', 54.0, 46.0, 17.4,
 '["Vietnam H5N1 outbreak", "South China Sea patrols", "Myanmar civil conflict"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily'),

('Oceania', 32.0, 30.0, 6.7,
 '["Pacific islands climate declaration", "Regional fishing rights disputes", "AUKUS security pact drills"]'::jsonb,
 '2026-03-10T00:00:00Z', 'daily');
