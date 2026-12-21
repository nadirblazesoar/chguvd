// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
/*
 * Showcase Seed Script for EventSphere
 * File: scripts/seed-showcase.js
 * 
 * Safely wipes database to zero and seeds 10 authentic Pakistani expos
 * with realistic exhibitors, booths, staff, attendees, tickets, sessions, and inquiries.
 */

const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const User = require('../src/models/User');
const Expo = require('../src/models/Expo');
const Booth = require('../src/models/Booth');
const Ticket = require('../src/models/Ticket');
const Session = require('../src/models/Session');
const Workshop = require('../src/models/Workshop');
const Inquiry = require('../src/models/Inquiry');
const Message = require('../src/models/Message');
const Document = require('../src/models/Document');
const Feedback = require('../src/models/Feedback');
const Analytics = require('../src/models/Analytics');
const Inventory = require('../src/models/Inventory');
const RegistryLog = require('../src/models/RegistryLog');

// 10 Verified Pakistani Exhibitions
const EXPO_DEFINITIONS = [
  {
    title: 'ITCN Asia',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Tech',
    theme: 'Digital Transformation',
    date: new Date('2026-11-20T09:00:00.000Z'),
    description: "Pakistan's flagship IT & telecom exhibition: cloud, cybersecurity, AI, ERP, startups",
    bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Systems Limited', rep: 'Asif Peer', email: 'asif.peer@systemsltd.com.pk', desc: 'Premier global SI and enterprise digital transformation partner.', web: 'https://systemsltd.com' },
      { name: '10Pearls', rep: 'Zeeshan Aftab', email: 'zeeshan.aftab@10pearls.com', desc: 'End-to-end digital development and product innovation lab.', web: 'https://10pearls.com' },
      { name: 'NetSol Technologies', rep: 'Salim Ghauri', email: 'salim.ghauri@netsol.com', desc: 'Leading provider of enterprise software for asset finance and leasing.', web: 'https://netsoltech.com' },
      { name: 'TRG Pakistan', rep: 'Zia Chishti', email: 'corporate@trgworld.com', desc: 'Global customer experience and digital AI orchestration.', web: 'https://trgpakistan.com' },
      { name: 'Afiniti Pakistan', rep: 'Kamran Malik', email: 'pk.operations@afiniti.com', desc: 'Behavioral artificial intelligence pairing systems for enterprise.', web: 'https://afiniti.com' },
      { name: 'Jazz Digital', rep: 'Aamir Ibrahim', email: 'enterprise@jazz.com.pk', desc: 'Cloud infrastructure, IoT connectivity, and fintech infrastructure.', web: 'https://jazz.com.pk' },
      { name: 'PTCL Cloud Solutions', rep: 'Hatem Bamatraf', email: 'cloud@ptcl.net.pk', desc: 'Tier-3 certified data centres, sovereign cloud, and SD-WAN.', web: 'https://ptcl.com.pk' },
      { name: 'Nayatel Enterprise', rep: 'Wahaj us Siraj', email: 'business@nayatel.com', desc: 'Ultra-low latency FTTH, enterprise cybersecurity, and surveillance.', web: 'https://nayatel.com' },
      { name: 'Arbisoft', rep: 'Yasser Bashir', email: 'yasser@arbisoft.com', desc: 'High-growth technology engineering and large-scale data crawling.', web: 'https://arbisoft.com' },
      { name: 'VentureDive', rep: 'Saad Bashir', email: 'saad@venturedive.com', desc: 'Digital innovation studio designing mobile mobility and mobility-tech.', web: 'https://venturedive.com' },
      { name: 'Confiz Solutions', rep: 'Raza Saeed', email: 'raza@confiz.com', desc: 'Global technology company building bespoke retail ERP and cloud apps.', web: 'https://confiz.com' },
      { name: 'Snoonu Tech Pakistan', rep: 'Hamza Farooq', email: 'tech.pk@snoonu.com', desc: 'Hyper-local logistics, e-commerce engine, and cloud kitchen tech.', web: 'https://snoonu.com' },
      { name: 'Careem Engineering', rep: 'Mudassir Sheikha', email: 'dev.pk@careem.com', desc: 'Everyday Super App platform engineering and mobility infrastructure.', web: 'https://careem.com' }
    ],
    sessions: [
      { title: 'Keynote: Pakistan AI Roadmap 2030', speaker: 'Dr. Zartash Uzmi', loc: 'Hall 1 - Main Auditorium', desc: 'National strategies for sovereign AI models and compute clusters.', offsetHours: 1 },
      { title: 'Zero-Trust Architecture in Banking & Fintech', speaker: 'Fatima Aslam', loc: 'Room A - Tech Stage', desc: 'Defending mission-critical payment rails against advanced threats.', offsetHours: 3 },
      { title: 'Scaling Cloud-Native Microservices to 10M DAU', speaker: 'Omer Farooq', loc: 'Room B - Developer Hub', desc: 'Architectural lessons from high-throughput distributed systems.', offsetHours: 5 },
      { title: 'Venture Capital & Tech Startups Outlook', speaker: 'Jehan Ara', loc: 'Hall 1 - Main Auditorium', desc: 'Fundraising landscape and growth opportunities across MENAP.', offsetHours: 7 },
      { title: 'Next-Gen Telecom: 5G Rollout Realities', speaker: 'Hassan Zaidi', loc: 'Room A - Tech Stage', desc: 'Infrastructure readiness and industrial IoT use cases.', offsetHours: 25 },
      { title: 'Cross-Border SaaS: Building from Karachi for the World', speaker: 'Bilal Athar', loc: 'Room B - Developer Hub', desc: 'Product positioning, international sales, and B2B growth.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Hands-on Generative AI & LLM Fine-Tuning Lab', instructor: 'Dr. Usman Khan', loc: 'Lab Hub Alpha', cat: 'Technical', desc: 'Practical deployment of open-weights models with quantized inference.' },
      { title: 'DevSecOps Automation with GitHub Actions & K8s', instructor: 'Adeel Raza', loc: 'Lab Hub Beta', cat: 'Technical', desc: 'Building immutable CI/CD pipelines with automated vulnerability triage.' }
    ]
  },
  {
    title: 'Health Asia',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Medical',
    theme: 'Health & Wellness',
    date: new Date('2026-12-05T09:00:00.000Z'),
    description: "Pakistan's biggest health & medical industry exhibition",
    bannerUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Shaukat Khanum Diagnostic Systems', rep: 'Dr. Faisal Sultan', email: 'diagnostics@skm.org.pk', desc: 'State-of-the-art laboratory testing and digital pathology.', web: 'https://shaukatkhanum.org.pk' },
      { name: 'Aga Khan Health Services', rep: 'Dr. Farhat Abbas', email: 'akhs.info@aku.edu', desc: 'Pioneering healthcare delivery network and hospital management systems.', web: 'https://aku.edu' },
      { name: 'Chughtai Healthcare Network', rep: 'Dr. Omar Chughtai', email: 'omar@chughtailab.com', desc: 'Comprehensive diagnostics, home care, and clinical pharmacy network.', web: 'https://chughtailab.com' },
      { name: 'Siemens Healthineers Pakistan', rep: 'Khurram Jameel', email: 'pk.siemens@siemens-healthineers.com', desc: 'Advanced imaging, MRI, CT, and AI-powered radiology suites.', web: 'https://siemens-healthineers.com' },
      { name: 'GE Healthcare Pakistan', rep: 'Dr. Salman Baig', email: 'info.pk@gehealthcare.com', desc: 'Precision medical imaging and ultrasound diagnostic equipment.', web: 'https://gehealthcare.com' },
      { name: 'Mindray Medical Pakistan', rep: 'Chen Wei', email: 'pk.sales@mindray.com', desc: 'Patient monitoring, life support systems, and in-vitro diagnostics.', web: 'https://mindray.com' },
      { name: 'BioCare Diagnostics', rep: 'Tariq Mehmood', email: 'contact@biocare.pk', desc: 'Immunoassay systems and automated microbiology instrumentation.', web: 'https://biocare.pk' },
      { name: 'Medtronic Pakistan', rep: 'Zubair Ansari', email: 'medtronic.pk@medtronic.com', desc: 'Minimally invasive surgical tech, cardiovascular devices, and implants.', web: 'https://medtronic.com' },
      { name: 'Abbott Laboratories Pakistan', rep: 'Syed Anis Ahmed', email: 'pk.abbott@abbott.com', desc: 'Clinical diagnostic instruments and nutrition science products.', web: 'https://pk.abbott' },
      { name: 'Roche Diagnostics Pakistan', rep: 'Dr. Asad Mian', email: 'roche.pakistan@roche.com', desc: 'Molecular diagnostics, point of care, and tissue pathology.', web: 'https://roche.com' },
      { name: 'Tabba Heart Institute Technology', rep: 'Dr. Bashir Hanif', email: 'tech@tabbaheart.org', desc: 'Specialized cardiovascular surgical tools and catheterization labs.', web: 'https://tabbaheart.org' },
      { name: 'Indus Hospital & Health Network', rep: 'Dr. Abdul Bari Khan', email: 'info@tih.org.pk', desc: 'Paperless electronic medical record systems and surgical care.', web: 'https://indushospital.org.pk' },
      { name: 'Getz Healthcare Devices', rep: 'Khalid Mahmood', email: 'devices@getzpharma.com', desc: 'Medical consumables, wound care, and specialized patient monitoring.', web: 'https://getzpharma.com' },
      { name: 'Shifa International Medical Systems', rep: 'Dr. Manzoor Qazi', email: 'systems@shifa.com.pk', desc: 'Integrated hospital workflow and specialized telemedicine platforms.', web: 'https://shifa.com.pk' }
    ],
    sessions: [
      { title: 'Keynote: Digital Health Transformation in South Asia', speaker: 'Dr. Zakiuddin Ahmed', loc: 'Hall 2 - Medical Congress', desc: 'AI in triage and remote clinical monitoring across rural provinces.', offsetHours: 1 },
      { title: 'Innovations in Robotic Minimally Invasive Surgery', speaker: 'Prof. Shamim Khan', loc: 'Room A - Clinical Theatre', desc: 'Precision surgical consoles and shorter patient recovery trajectories.', offsetHours: 3 },
      { title: 'Molecular Pathology & Personalized Oncology', speaker: 'Dr. Asim Jamal', loc: 'Room B - Diagnostics Forum', desc: 'Genomic sequencing integration into everyday clinical protocols.', offsetHours: 5 },
      { title: 'Medical Equipment Lifecycle & Biomedical Engineering', speaker: 'Engr. Tariq Sheikh', loc: 'Hall 2 - Medical Congress', desc: 'Hospital equipment calibration standards and uptime strategies.', offsetHours: 7 },
      { title: 'Telemedicine at Scale: Reaching Underserved Populations', speaker: 'Dr. Sara Gillani', loc: 'Room A - Clinical Theatre', desc: 'EHR interoperability and mobile health delivery channels.', offsetHours: 25 },
      { title: 'Hospital Infection Control & Modern Sterilization', speaker: 'Dr. Nighat Sultana', loc: 'Room B - Diagnostics Forum', desc: 'Preventing nosocomial transmission in intensive care units.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Advanced Point-of-Care Ultrasound (POCUS) Simulation', instructor: 'Dr. Kamran Haider', loc: 'Clinical Sim Center 1', cat: 'Professional Development', desc: 'Bedside echocardiography and FAST ultrasound scans for emergency medicine.' },
      { title: 'Hospital Information System (HIS) Interoperability Standards', instructor: 'Engr. M. Bilal', loc: 'Clinical Sim Center 2', cat: 'Technical', desc: 'Configuring HL7 and FHIR clinical APIs for diagnostic feeds.' }
    ]
  },
  {
    title: 'Pharma Asia',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Medical',
    theme: 'Research & Development',
    date: new Date('2026-12-18T09:00:00.000Z'),
    description: 'Pharmaceutical machinery & industry exhibition',
    bannerUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Searle Company Limited', rep: 'Nadeem Ahmed', email: 'corporate@searlecompany.com', desc: 'Multinational pharmaceutical manufacturing and biotechnology ventures.', web: 'https://searlecompany.com' },
      { name: 'Ferozsons Laboratories', rep: 'Osman Khalid Waheed', email: 'info@ferozsons-labs.com', desc: 'Biological therapeutics, oncology formulations, and global partnerships.', web: 'https://ferozsons-labs.com' },
      { name: 'Highnoon Laboratories', rep: 'Dr. Adeel Abbas', email: 'info@highnoon.com.pk', desc: 'Cardiovascular, metabolic, and gastroenterology therapeutic treatments.', web: 'https://highnoon.com.pk' },
      { name: 'Sami Pharmaceuticals', rep: 'Shabbir Malik', email: 'info@samipharmapk.com', desc: 'Large-scale sterile injectable facilities and solid dosage forms.', web: 'https://samipharmapk.com' },
      { name: 'Martin Dow Limited', rep: 'Javed Ghulam Mohammad', email: 'contact@martindow.com', desc: 'European-standard cGMP certified production and pharmaceutical marketing.', web: 'https://martindow.com' },
      { name: 'CCL Pharmaceuticals', rep: 'Kashif Sajjad Akhtar', email: 'info@cclpharma.com', desc: 'Emerging market pharmaceutical footprint with multi-country presence.', web: 'https://cclpharma.com' },
      { name: 'Hilton Pharma', rep: 'Sardar Yasin Malik', email: 'info@hiltonpharma.com', desc: 'High-potency active ingredient manufacturing and formulation research.', web: 'https://hiltonpharma.com' },
      { name: 'Syntegon Pharma Technology PK', rep: 'Stephan Meyer', email: 'pk.sales@syntegon.com', desc: 'Sterile vial filling, inspection, and high-speed blister packaging lines.', web: 'https://syntegon.com' },
      { name: 'GlaxoSmithKline Pakistan', rep: 'Erum Shakir Rahim', email: 'pk.corporate@gsk.com', desc: 'Global research-based pharmaceutical and vaccine solutions.', web: 'https://pk.gsk.com' },
      { name: 'Bosch Pharma', rep: 'Zahid Saeed', email: 'info@boschpharma.com', desc: 'Cephalosporin sterile manufacturing and formulation chemistry.', web: 'https://boschpharma.com' },
      { name: 'PharmEvo Private Limited', rep: 'Haroon Qassim', email: 'info@pharmevo.biz', desc: 'Preventive medicine, research foundations, and health education.', web: 'https://pharmevo.biz' },
      { name: 'Horizon Pharma Machinery', rep: 'Dr. Imran Latif', email: 'sales@horizonmachinery.pk', desc: 'Tablet compression presses, fluid bed dryers, and cleanroom air systems.', web: 'https://horizonmachinery.pk' },
      { name: 'Atco Laboratories', rep: 'Sultan Mawji', email: 'corporate@atcolab.com', desc: 'Automated liquid syrups, eye drops, and solid oral dosage forms.', web: 'https://atcolab.com' },
      { name: 'Macter International', rep: 'Dr. Asad Aslam', email: 'info@macter.com', desc: 'Lyophilized injectables and specialized biotech production.', web: 'https://macter.com' }
    ],
    sessions: [
      { title: 'Global cGMP Compliance & PIC/S Inspection Standards', speaker: 'Dr. Shahid Murtaza', loc: 'Pharma Hall A', desc: 'Aligning national manufacturing plants with international regulatory audits.', offsetHours: 1 },
      { title: 'Automation in Sterile Injectable Formulations', speaker: 'Engr. Markus Weber', loc: 'Pharma Tech Theatre', desc: 'Isolator technology and automated particulate camera inspection.', offsetHours: 3 },
      { title: 'Bioavailability & Dissolution Profiling in Generic Drug Development', speaker: 'Prof. Dr. Tasneem Akhtar', loc: 'Pharma Hall B', desc: 'Overcoming formulation hurdles in oral solid dosage forms.', offsetHours: 5 },
      { title: 'Green Chemistry & Solvent Recovery in Bulk Synthesis', speaker: 'Dr. Rehan Burney', loc: 'Pharma Hall A', desc: 'Reducing carbon footprint and effluent discharge in API plants.', offsetHours: 7 },
      { title: 'Cold-Chain Integrity & Vaccine Track-and-Trace', speaker: 'Saqib Mehmood', loc: 'Pharma Tech Theatre', desc: 'IoT data-loggers and GS1 serialization compliance.', offsetHours: 25 },
      { title: 'Biopharma & Monoclonal Antibodies Localization', speaker: 'Dr. Nadia Jamil', loc: 'Pharma Hall B', desc: 'Building domestic bioprocess bioreactor infrastructure in Pakistan.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Validation Protocols for Cleanroom HVAC Systems', instructor: 'Engr. Tariq Zubairi', loc: 'Cleanroom Workshop Lab', cat: 'Technical', desc: 'HEPA filter DOP integrity testing and differential pressure mapping.' },
      { title: 'High-Performance Liquid Chromatography (HPLC) Method Validation', instructor: 'Dr. Sanaullah Khan', loc: 'Analytical Chem Lab', cat: 'Technical', desc: 'System suitability, linearity, and precision verification guidelines.' }
    ]
  },
  {
    title: 'Textile Asia',
    location: 'Expo Centre Lahore, Lahore',
    category: 'Business',
    theme: 'Industry 4.0',
    date: new Date('2027-01-12T09:00:00.000Z'),
    description: 'Textiles & textile machinery, one of South Asia’s largest',
    bannerUrl: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Nishat Mills Limited', rep: 'Mian Mansha', email: 'corporate@nishatmills.com', desc: 'Vertically integrated textile conglomerate: spinning, weaving, and apparel.', web: 'https://nishatmillsltd.com' },
      { name: 'Gul Ahmed Textile Mills', rep: 'Ziad Bashir', email: 'info@gulahmed.com', desc: 'Iconic composite textile mill, home textiles, and premium retail fabrics.', web: 'https://gulahmed.com' },
      { name: 'Alkaram Textile Mills', rep: 'Fawad Anwar', email: 'info@alkaram.com', desc: 'World-class export quality fabrics and high-performance technical yarns.', web: 'https://alkaram.com' },
      { name: 'Sapphire Finishing Mills', rep: 'Nabeel Abdullah', email: 'corporate@sapphiremills.com', desc: 'Workwear and specialized protective apparel for industrial safety.', web: 'https://sapphiremills.com' },
      { name: 'Artistic Milliners', rep: 'Murtaza Ahmed', email: 'sustainability@artisticmilliners.com', desc: 'Global denim innovation leader with circular recycled denim lines.', web: 'https://artisticmilliners.com' },
      { name: 'Interloop Limited', rep: 'Navid Fazil', email: 'sustainability@interloop.com.pk', desc: 'Global hosiery, denim, and seamless apparel supplier for Fortune 500 brands.', web: 'https://interloop-pk.com' },
      { name: 'Soorty Enterprises', rep: 'Asad Soorty', email: 'future@soorty.com', desc: 'Pioneering eco-friendly ozone denim wash and sustainable fiber engineering.', web: 'https://soorty.com' },
      { name: 'Masood Textile Mills', rep: 'Shahid Nazir', email: 'info@masoodtextile.com', desc: 'State-of-the-art knitting, dyeing, and automated garment stitching.', web: 'https://masoodtextile.com' },
      { name: 'Kohinoor Textile Mills', rep: 'Aamir Fayyaz', email: 'info@ktml.com', desc: 'Premium greige cloth, dyed fabric, and high-thread-count sheeting.', web: 'https://kmlg.com' },
      { name: 'Feroze1888 Mills', rep: 'Rehan Rahman', email: 'info@feroze1888.com', desc: 'Leading manufacturer and exporter of specialized terry towels globally.', web: 'https://feroze1888.com' },
      { name: 'Crescent Bahuman Limited', rep: 'Rizwan Shafi', email: 'denim@crescentbahuman.com', desc: 'Pakistan’s premier eco-responsible denim wet processing setup.', web: 'https://cbl.com.pk' },
      { name: 'Rieter Textile Systems Pakistan', rep: 'Hanspeter Meier', email: 'pk.rieter@rieter.com', desc: 'Swiss precision short-staple yarn spinning machinery and systems.', web: 'https://rieter.com' },
      { name: 'Picanol Weaving Machines', rep: 'Johan Verstraete', email: 'picanol.pk@picanol.be', desc: 'High-speed airjet and rapier weaving machines for modern mills.', web: 'https://picanol.be' },
      { name: 'Trützschler Pakistan Machinery', rep: 'Heinrich Trützschler', email: 'sales.pk@truetzschler.de', desc: 'Blowroom and carding machinery ensuring optimal raw cotton yield.', web: 'https://truetzschler.com' }
    ],
    sessions: [
      { title: 'Industry 4.0 in Textile Spinning & Weaving', speaker: 'Engr. Jamil Akhtar', loc: 'Hall A - Main Arena', desc: 'Real-time spindle monitoring, sensor arrays, and predictive machine maintenance.', offsetHours: 1 },
      { title: 'Zero Liquid Discharge (ZLD) in Textile Dyeing', speaker: 'Dr. Tanveer Hussain', loc: 'Seminar Room 1', desc: 'Water recycling protocols and closed-loop effluent treatment plants.', offsetHours: 3 },
      { title: 'EU Carbon Border Adjustment Mechanism (CBAM) Compliance', speaker: 'Ayesha Aziz', loc: 'Seminar Room 2', desc: 'Decarbonizing textile supply chains for European retail markets.', offsetHours: 5 },
      { title: 'High-Value Technical Textiles & Geotextiles', speaker: 'Dr. Yasir Nawab', loc: 'Hall A - Main Arena', desc: 'Opportunities in military ballistic fabrics, agro-textiles, and med-textiles.', offsetHours: 7 },
      { title: 'Circular Economy: Regenerated Cotton and PET Fibers', speaker: 'Khurram Nayyar', loc: 'Seminar Room 1', desc: 'Mechanical and chemical recycling setups for post-consumer garments.', offsetHours: 25 },
      { title: 'Automation and Robotics in Garment Sewing Lines', speaker: 'Engr. Waqas Rauf', loc: 'Seminar Room 2', desc: 'Automated fabric spreaders, laser cutters, and overhead conveyor hangars.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Digital Textile Inkjet Printing & Color Calibration Masterclass', instructor: 'Marco Bellini', loc: 'Textile Design Lab', cat: 'Technical', desc: 'Reactive and disperse dye digital color management profiles on natural cotton.' },
      { title: 'Energy Auditing & Steam Optimization in Textile Finishing', instructor: 'Engr. M. Sohail', loc: 'Engineering Lab 3', cat: 'Technical', desc: 'Boiler efficiency enhancement and waste heat recovery exchangers.' }
    ]
  },
  {
    title: 'Build Asia',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Business',
    theme: 'Enterprise Solutions',
    date: new Date('2027-01-25T09:00:00.000Z'),
    description: 'Building materials & construction machinery',
    bannerUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Lucky Cement Limited', rep: 'Muhammad Ali Tabba', email: 'corporate@lucky-cement.com', desc: 'Pakistan’s largest cement manufacturer with international grinding mills.', web: 'https://lucky-cement.com' },
      { name: 'Bestway Cement', rep: 'Zameer Choudrey', email: 'info@bestway.com.pk', desc: 'Major cement producer with waste heat recovery and eco-friendly kilns.', web: 'https://bestway.com.pk' },
      { name: 'Mughal Steel', rep: 'Khurram Mughal', email: 'sales@mughalsteel.com', desc: 'Earthquake-resistant Grade-60 and Grade-80 deformed rebar production.', web: 'https://mughalsteel.com' },
      { name: 'Amreli Steels Limited', rep: 'Hadi Akberali', email: 'corporate@amrelisteels.com', desc: 'Pioneers in high-strength thermo-mechanically treated (TMT) steel rebars.', web: 'https://amrelisteels.com' },
      { name: 'DG Khan Cement', rep: 'Mian Raza Mansha', email: 'info@dgcement.com', desc: 'Clinker and Portland cement manufacturing for major infrastructural mega-projects.', web: 'https://dgcement.com' },
      { name: 'Master Tiles & Ceramics', rep: 'Sheikh Mahmood Iqbal', email: 'info@mastertiles.com', desc: 'Italian technology porcelain floor and wall tiles with glazed finishes.', web: 'https://mastertiles.com' },
      { name: 'Shabbir Tiles & Ceramics - Stile', rep: 'Rafiq Habib', email: 'info@stile.com.pk', desc: 'Renowned ceramic and porcelain architectural building materials.', web: 'https://stile.com.pk' },
      { name: 'Diamond Foam & Insulation', rep: 'Mian Tariq', email: 'insulation@diamondfoam.com', desc: 'Extruded polystyrene (XPS) thermal roof and cold-storage insulation.', web: 'https://diamondfoam.com' },
      { name: 'Caterpillar Mantrac Pakistan', rep: 'Mohamed Mansour', email: 'pk.info@mantrac.com', desc: 'Heavy earthmoving excavators, bulldozers, and prime power generation.', web: 'https://mantracgroup.com' },
      { name: 'Komatsu Heavy Machinery PK', rep: 'Hiroshi Tanaka', email: 'sales@komatsu.com.pk', desc: 'Hydraulic excavators, wheel loaders, and mining transport equipment.', web: 'https://komatsu.com' },
      { name: 'Sika Pakistan Chemical Systems', rep: 'Naveed Hashmi', email: 'info@pk.sika.com', desc: 'Construction chemicals, concrete admixtures, and waterproofing membranes.', web: 'https://sika.com' },
      { name: 'Berger Paints Pakistan', rep: 'Maqbool H.H. Rahimtoola', email: 'info@berger.com.pk', desc: 'Architectural finishes, epoxy coatings, and corrosion-prevention paints.', web: 'https://berger.com.pk' },
      { name: 'Brighto Paints', rep: 'Atif Riaz', email: 'corporate@brightopaints.com', desc: 'Lead-free synthetic enamel, weather coatings, and industrial coatings.', web: 'https://brightopaints.com' },
      { name: 'Habib Construction Services', rep: 'Malik Ahmad Khan', email: 'info@habibconstruction.com', desc: 'Flyovers, motorways, BRT networks, and civil engineering execution.', web: 'https://habibconstruction.com' }
    ],
    sessions: [
      { title: 'Modern Seismic Design Codes & High-Rise Safety', speaker: 'Prof. Dr. Sarosh Lodhi', loc: 'Build Centre Stage', desc: 'Structural resilience standards for coastal and fault-line urban zones.', offsetHours: 1 },
      { title: 'Green Building Certifications: LEED Gold in Pakistan', speaker: 'Ar. Farooq Moosa', loc: 'Architectural Hall', desc: 'Passive cooling, solar envelopes, and thermal insulation integration.', offsetHours: 3 },
      { title: 'Heavy Equipment Telematics & Fleet Fleet Safety', speaker: 'Engr. Haris Bin Tariq', loc: 'Build Centre Stage', desc: 'GPS-guided grade control and preventive maintenance on mega sites.', offsetHours: 5 },
      { title: 'Concrete Admixtures & Ultra-High-Performance Mixes', speaker: 'Dr. M. Zeeshan', loc: 'Materials Hall', desc: 'Silica fume and superplasticizer formulations for extended lifespan.', offsetHours: 7 },
      { title: 'Prefabricated Precast Concrete in Rapid Urban Housing', speaker: 'Engr. Imran Saeed', loc: 'Architectural Hall', desc: 'Modular cast panels lowering on-site construction timelines by 60%.', offsetHours: 25 },
      { title: 'Waterproofing Strategies for Basement Substructures', speaker: 'Tahir Chaudhry', loc: 'Materials Hall', desc: 'Self-healing crystalline admixtures and bituminous sheet membranes.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Building Information Modeling (BIM) with Revit & Navisworks', instructor: 'Ar. Huma Bilal', loc: 'BIM Computer Suite', cat: 'Technical', desc: 'Clash detection and automated 4D construction scheduling.' },
      { title: 'Concrete Strength Non-Destructive Testing (NDT)', instructor: 'Engr. Rashid Minhas', loc: 'Materials Testing Lab', cat: 'Technical', desc: 'Rebound hammer, ultrasonic pulse velocity, and core sample analysis.' }
    ]
  },
  {
    title: 'Food Asia',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Business',
    theme: 'Innovation',
    date: new Date('2027-02-08T09:00:00.000Z'),
    description: 'Food industry trade exhibition',
    bannerUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'FrieslandCampina Engro Foods', rep: 'Ali Ahmed Khan', email: 'corporate@frieslandcampina.com.pk', desc: 'Dairy farming development, processed milk, and infant nutrition.', web: 'https://frieslandcampina.com.pk' },
      { name: 'National Foods Limited', rep: 'Abrar Hasan', email: 'corporate@nfoods.com', desc: 'Heritage recipe spice mixes, pickles, culinary sauces, and rice.', web: 'https://nfoods.com' },
      { name: 'Shan Foods Private Limited', rep: 'Sikandar Sultan', email: 'info@shanfoods.com', desc: 'Global spice blends, packaged desserts, seasonings exported to 70+ nations.', web: 'https://shanfoods.com' },
      { name: 'Mitchell’s Fruit Farms', rep: 'Syed Mohammad Mehdi', email: 'info@mitchells.com.pk', desc: 'Oldest food company in Pakistan: jams, squashes, confectionery, and preserves.', web: 'https://mitchells.com.pk' },
      { name: 'Shezan International', rep: 'Mahmood Shah', email: 'contact@shezan.com', desc: 'Mango fruit juices, squashes, tomato ketchup, and canned delicacies.', web: 'https://shezan.com' },
      { name: 'Tapal Tea Private Limited', rep: 'Aftab Tapal', email: 'corporate@tapaltea.com', desc: 'Pakistan’s largest branded tea blender: Danedar, Mezban, and Green Tea.', web: 'https://tapaltea.com' },
      { name: 'Mehran Spice & Food Industries', rep: 'Haji Mohammad Arshad', email: 'sales@mehrangroup.com', desc: 'Exquisite basmati rice processing, recipe mixes, and sweet mixes.', web: 'https://mehrangroup.com' },
      { name: 'Fauji Meat Limited', rep: 'Lt Gen Anwar Ali', email: 'sales@faujimeat.com', desc: 'Asia’s largest halal meat processing complex with blast freezing tunnels.', web: 'https://faujimeat.com' },
      { name: 'Tetra Pak Pakistan Limited', rep: 'Patrik Bosander', email: 'pk.tetrapak@tetrapak.com', desc: 'Aseptic packaging and liquid processing food safety technology.', web: 'https://tetrapak.com' },
      { name: 'Dawn Foods - Golden Harvest', rep: 'Munir Hussain', email: 'sales@dawnfoods.com.pk', desc: 'Parathas, nuggets, samosas, and frozen ready-to-cook treats.', web: 'https://dawnfoods.com.pk' },
      { name: 'K&N’s Foods', rep: 'Khalil Sattar', email: 'contact@kns.com.pk', desc: 'Integrated poultry processing, sausage lines, and quick-serve foods.', web: 'https://kns.com.pk' },
      { name: 'Ismail Industries - Candyland', rep: 'Miftah Ismail', email: 'corporate@ismailindustries.com', desc: 'Confectionery, biscuits, snack foods, and flexible packaging films.', web: 'https://ismailindustries.com' },
      { name: 'Hilal Foods Private Limited', rep: 'Faisal Hilal', email: 'info@hilalfoods.com.pk', desc: 'Cakes, chocolates, gummies, and children’s confectioneries.', web: 'https://hilalfoods.com.pk' },
      { name: 'Gourmet Foods Pakistan', rep: 'Ch. Muhammad Nawaz', email: 'info@gourmetpakistan.com', desc: 'Artisanal bakeries, soft drinks, ice creams, and catering hospitality.', web: 'https://gourmetpakistan.com' }
    ],
    sessions: [
      { title: 'Halal Food Supply Chains & International Export Certifications', speaker: 'Mufti Zubair Usmani', loc: 'Food Forum Stage', desc: 'Meeting GCC, Malaysian, and European halal compliance audits.', offsetHours: 1 },
      { title: 'Cold-Chain Logistics in Perishable Agro-Commodities', speaker: 'Dr. Mubashir Mehdi', loc: 'Agro Stage', desc: 'Preventing post-harvest loss in mango, citrus, and dairy corridors.', offsetHours: 3 },
      { title: 'Modern Aseptic Packaging & Shelf-Life Extension', speaker: 'Engr. Per-Olov Lind', loc: 'Processing Hall', desc: 'Multi-layer barrier carton tech preserving taste without chemical additives.', offsetHours: 5 },
      { title: 'Food Safety Auditing: HACCP and ISO 22000 in Practice', speaker: 'Dr. Samina Asad', loc: 'Food Forum Stage', desc: 'Systematic hazard analysis and critical control points on factory floors.', offsetHours: 7 },
      { title: 'Plant-Based Proteins & Functional Food Formulations', speaker: 'Chef Hadiqa Malik', loc: 'Agro Stage', desc: 'Developing clean-label fortified snacks for domestic retail shelves.', offsetHours: 25 },
      { title: 'Waste Reduction & Biomass Utilization in Food Processing', speaker: 'Dr. M. Naeem', loc: 'Processing Hall', desc: 'Turning fruit pulping waste and spent grains into renewable bioenergy.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Sensory Evaluation & Organoleptic Testing of Consumer Foods', instructor: 'Dr. Shahzad Zafar', loc: 'Sensory Lab 1', cat: 'Professional Development', desc: 'Double-blind triangle testing, flavor profiling, and texture metrics.' },
      { title: 'Sanitation CIP (Clean-In-Place) Engineering Protocols', instructor: 'Engr. Farhan Tariq', loc: 'Plant Automation Lab', cat: 'Technical', desc: 'Caustic wash, acid neutralization, and sanitization validation loops.' }
    ]
  },
  {
    title: 'Pakistan Auto Show (PAPS)',
    location: 'Expo Centre Lahore, Lahore',
    category: 'Business',
    theme: 'Innovation',
    date: new Date('2027-02-20T09:00:00.000Z'),
    description: "PAAPAM's flagship auto & auto-parts show",
    bannerUrl: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Indus Motor Company - Toyota', rep: 'Ali Asghar Jamali', email: 'corporate@toyota-indus.com', desc: 'Toyota passenger cars, commercial Hilux, and Hybrid Electric Vehicles (HEV).', web: 'https://toyota-indus.com' },
      { name: 'Pak Suzuki Motor Company', rep: 'Hiroshi Kawamura', email: 'customer.care@paksuzuki.com.pk', desc: 'Compact city cars, light commercial vans, and high-volume motorcycles.', web: 'https://paksuzuki.com.pk' },
      { name: 'Honda Atlas Cars Pakistan', rep: 'Maqsood Rehman', email: 'info@honda.com.pk', desc: 'Premium sedan cars, crossover SUVs, and precision automobile assembly.', web: 'https://honda.com.pk' },
      { name: 'Atlas Battery Limited - AGS', rep: 'Fasihuddin Khan', email: 'info@atlasbattery.com.pk', desc: 'Maintenance-free automotive lead-acid and hybrid vehicle batteries.', web: 'https://atlasbattery.com.pk' },
      { name: 'General Tyre and Rubber Company', rep: 'Hussain Kuli Khan', email: 'sales@gentipak.com', desc: 'Radial passenger, truck, bus, and tractor tyres engineered for local roads.', web: 'https://gentipak.com' },
      { name: 'Master Changan Motors', rep: 'Danial Malik', email: 'corporate@changan.com.pk', desc: 'Modern SUVs, sedans, and light-duty pickup trucks with BlueCore engines.', web: 'https://changan.com.pk' },
      { name: 'Hyundai Nishat Motor', rep: 'Tatsuya Sato', email: 'contact@hyundai-nishat.com', desc: 'Premium crossover SUVs, hybrid sedans, and smart mobility tech.', web: 'https://hyundai-nishat.com' },
      { name: 'Sazgar Engineering Works', rep: 'Mian Asad Hameed', email: 'sales@sazgar.com', desc: 'Electric three-wheelers, clean-fuel CNG rickshaws, and Haval SUV lineup.', web: 'https://sazgar.com' },
      { name: 'Ghandhara Nissan Limited', rep: 'Ahmed Kuli Khan', email: 'info@ghandharanissan.com.pk', desc: 'Heavy commercial trucks, prime movers, and automotive manufacturing.', web: 'https://ghandharanissan.com.pk' },
      { name: 'Millat Tractors Limited', rep: 'Sikandar Mustafa Khan', email: 'info@millat.com.pk', desc: 'Agricultural tractors, diesel generators, and tractor-drawn implements.', web: 'https://millat.com.pk' },
      { name: 'Al-Ghazi Tractors Limited', rep: 'Mohammad Shahid', email: 'sales@alghazitractors.com', desc: 'New Holland agricultural machinery and specialized farming implements.', web: 'https://alghazitractors.com' },
      { name: 'Service Industries - Servis Tyres', rep: 'Arif Saeed', email: 'servis.tyres@servis.com', desc: 'Market leader in two-wheeler and three-wheeler motorcycle tyres.', web: 'https://servistyres.com' },
      { name: 'Panther Tyres Limited', rep: 'Mian Iftikhar', email: 'corporate@panthertyres.com', desc: 'Automotive tubes, agricultural tyres, and export-grade rubber tracks.', web: 'https://panthertyres.com' },
      { name: 'Agriauto Industries Limited', rep: 'Fahim Kapadia', email: 'info@agriauto.com.pk', desc: 'Shock absorbers, struts, steering gears, and motorcycle front forks.', web: 'https://agriauto.com.pk' }
    ],
    sessions: [
      { title: 'Electric Vehicle Policy & Localization Roadmap for Pakistan', speaker: 'Asim Ayaz (EDB)', loc: 'Auto Main Arena', desc: 'Charging network infrastructure, battery assembly incentives, and local supply chain.', offsetHours: 1 },
      { title: 'Vendor Development & Tier-1 Parts Localization', speaker: 'Engr. Abdul Razak Gauhar', loc: 'PAAPAM Auditorium', desc: 'Precision CNC machining and sheet-metal die manufacturing capabilities.', offsetHours: 3 },
      { title: 'Battery Chemistries: LFP vs NMC for Two-Wheeler Fleets', speaker: 'Dr. Naveed Ramzan', loc: 'Tech Theatre 1', desc: 'Thermal runaway prevention and cycle life performance under 45°C ambient heat.', offsetHours: 5 },
      { title: 'Crashworthiness, ADAS & Global Safety Standards', speaker: 'Engr. Bilal Masood', loc: 'Auto Main Arena', desc: 'Implementing UNECE vehicle safety regulations for Pakistani homologation.', offsetHours: 7 },
      { title: 'Autonomous Fleet Telematics & Predictive Diagnostics', speaker: 'Kashif Zaidi', loc: 'PAAPAM Auditorium', desc: 'CAN-bus integration and connected vehicle fleet telemetry systems.', offsetHours: 25 },
      { title: 'Foundry & Metallurgy Innovations in Automotive Castings', speaker: 'Dr. Tariq Bhatti', loc: 'Tech Theatre 1', desc: 'Spheroidal graphite iron and lightweight aluminum die-casting alloys.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Automotive Engine ECU Tuning & CAN Diagnostics Workshop', instructor: 'Engr. Zubair Farooqi', loc: 'Automotive Dyno Lab', cat: 'Technical', desc: 'OBD-II live packet decoding, fuel mapping, and ignition timing optimization.' },
      { title: 'EV Lithium-Ion Battery Pack Disassembly & BMS Safety', instructor: 'Dr. Sohail Asghar', loc: 'Battery Sim Hub', cat: 'Technical', desc: 'Cell balancing, thermal monitoring, and high-voltage contactor safeguards.' }
    ]
  },
  {
    title: 'Dawn Education Expo',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Education',
    theme: 'Entrepreneurship',
    date: new Date('2027-03-05T09:00:00.000Z'),
    description: 'Universities, colleges & study-abroad',
    bannerUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Lahore University of Management Sciences (LUMS)', rep: 'Dr. Tariq Jadoon', email: 'admissions@lums.edu.pk', desc: 'Premier research university with world-class business, science, and law schools.', web: 'https://lums.edu.pk' },
      { name: 'Institute of Business Administration (IBA)', rep: 'Dr. S Akbar Zaidi', email: 'admissions@iba.edu.pk', desc: 'Pioneer business school in Pakistan fostering entrepreneurship and policy leadership.', web: 'https://iba.edu.pk' },
      { name: 'National University of Sciences & Technology (NUST)', rep: 'Rector Office', email: 'admissions@nust.edu.pk', desc: 'Top engineering and technology institute with robust incubation parks.', web: 'https://nust.edu.pk' },
      { name: 'Ghulam Ishaq Khan Institute (GIKI)', rep: 'Prof. Dr. Fazal Ahmad Khalid', email: 'info@giki.edu.pk', desc: 'Center of excellence in engineering sciences, metallurgy, and artificial intelligence.', web: 'https://giki.edu.pk' },
      { name: 'Aga Khan University - Medical College', rep: 'Dr. Farhat Abbas', email: 'med.admissions@aku.edu', desc: 'Globally accredited clinical education, nursing sciences, and healthcare research.', web: 'https://aku.edu' },
      { name: 'FAST-NUCES', rep: 'Dr. Aftab Maroof', email: 'admissions@nu.edu.pk', desc: 'Pakistan’s top computer science alumni network and software engineering faculty.', web: 'https://nu.edu.pk' },
      { name: 'British Council Pakistan', rep: 'James Hampson', email: 'studyuk.pk@britishcouncil.org', desc: 'Official gateway for UK higher education, IELTS testing, and Chevening scholarships.', web: 'https://britishcouncil.pk' },
      { name: 'IDP Education Pakistan', rep: 'Humayun Bin Akram', email: 'info.pakistan@idp.com', desc: 'Official co-owner of IELTS and global student placement for Australia and Canada.', web: 'https://idp.com/pakistan' },
      { name: 'DAAD German Academic Exchange', rep: 'Inge Iqbal', email: 'info@daad-pakistan.org', desc: 'Tuition-free German university programs, research grants, and doctoral fellowships.', web: 'https://daad.de' },
      { name: 'EducationUSA Pakistan - USEFP', rep: 'Rita Akhtar', email: 'advising@usefp.org', desc: 'Official US State Department educational advising network and Fulbright scholarships.', web: 'https://usefp.org' },
      { name: 'Habib University', rep: 'Wasif Rizvi', email: 'admissions@habib.edu.pk', desc: 'Liberal arts and interdisciplinary STEM undergraduate education in Karachi.', web: 'https://habib.edu.pk' },
      { name: 'University of Lahore (UOL)', rep: 'Awais Raoof', email: 'info@uol.edu.pk', desc: 'Multidisciplinary university offering medicine, pharmacy, allied health, and arts.', web: 'https://uol.edu.pk' },
      { name: 'Beaconhouse International College', rep: 'Kasim Kasuri', email: 'bic.info@bic.edu.pk', desc: 'Transnational degree programs affiliated with University of London and Pearson.', web: 'https://bic.edu.pk' },
      { name: 'Roots Millennium Education', rep: 'Chaudhry Faisal Mushtaq', email: 'info@millenniumschools.edu.pk', desc: 'K-12 international baccalaureate and UK university foundation pathways.', web: 'https://millenniumschools.edu.pk' }
    ],
    sessions: [
      { title: 'Demystifying the Fulbright & Chevening Scholarship Applications', speaker: 'Zehra Arshad', loc: 'Auditorium 1', desc: 'Crafting compelling personal statements and demonstrating community leadership.', offsetHours: 1 },
      { title: 'The Future of AI and Tech Degrees: What Employers Want', speaker: 'Dr. Awais Rasheed', loc: 'Career Theatre', desc: 'Bridging university curricula with global software and data engineering jobs.', offsetHours: 3 },
      { title: 'Study in Germany: Engineering Programs Without Tuition Fees', speaker: 'Dr. Markus Becker', loc: 'International Stage', desc: 'Visa processing, blocked accounts, and English-taught Master’s degrees.', offsetHours: 5 },
      { title: 'Liberal Arts Education: Fostering Critical Thinking in STEM', speaker: 'Dr. Christopher Candland', loc: 'Auditorium 1', desc: 'Why interdisciplinary problem solvers lead multinational enterprises.', offsetHours: 7 },
      { title: 'Navigating the Post-Graduation Work Visa (PGWP) in Canada & UK', speaker: 'Faraz Haider', loc: 'Career Theatre', desc: 'Immigration point systems and in-demand occupational shortage categories.', offsetHours: 25 },
      { title: 'Entrepreneurship on Campus: Incubators and Seed Grants', speaker: 'Sayyed Ahmad Masud', loc: 'International Stage', desc: 'Commercializing university IP and launching student-led venture startups.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'IELTS Academic Writing & Speaking Band 8.5 Strategy Lab', instructor: 'Rachel Green', loc: 'Language Sim Suite', cat: 'Professional Development', desc: 'Task 2 essay structuring, lexical resource expansion, and mock speaking drills.' },
      { title: 'Academic Statement of Purpose (SOP) Live Review & Critique', instructor: 'Dr. Nadia Parveen', loc: 'Admissions Lab', cat: 'Professional Development', desc: 'Interactive workshop deconstructing real successful Ivy League SOPs.' }
    ]
  },
  {
    title: 'Solar Pakistan Exhibition',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Tech',
    theme: 'Sustainability',
    date: new Date('2027-03-18T09:00:00.000Z'),
    description: 'Solar & renewable energy, by FAKT Exhibitions',
    bannerUrl: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Reon Energy Limited', rep: 'Mujtaba Khan', email: 'solutions@reonenergy.com', desc: 'Industrial rooftop solar, captive microgrids, and battery storage integration.', web: 'https://reonenergy.com' },
      { name: 'Zonergy Pakistan Solar', rep: 'Richard Guo', email: 'pk.service@zonergy.com', desc: 'Utility-scale solar farms, smart off-grid kits, and high-efficiency panels.', web: 'https://zonergy.com' },
      { name: 'JinkoSolar Pakistan', rep: 'Leo Wang', email: 'sales.pk@jinkosolar.com', desc: 'N-Type TOPCon ultra-high efficiency bifacial solar photovoltaic modules.', web: 'https://jinkosolar.com' },
      { name: 'LONGi Solar Pakistan', rep: 'Dennis She', email: 'pk.longi@longi.com', desc: 'World’s leading monocrystalline silicon wafer and module producer.', web: 'https://longi.com' },
      { name: 'Huawei Digital Power Pakistan', rep: 'Shahzad Ahmed', email: 'solar.pk@huawei.com', desc: 'Smart string solar inverters, utility-scale battery energy storage systems.', web: 'https://solar.huawei.com' },
      { name: 'Sungrow Power Pakistan', rep: 'Jack Gu', email: 'sungrow.pk@sungrowpower.com', desc: 'Central and string photovoltaic inverters and floating solar tech.', web: 'https://sungrowpower.com' },
      { name: 'Inverex Solar Energy', rep: 'Zakir Ali', email: 'support@inverexpower.com', desc: 'Household hybrid solar inverters, lithium battery banks, and solar panels.', web: 'https://inverexpower.com' },
      { name: 'MaxPower Solar Systems', rep: 'Engr. Nadeem Sheikh', email: 'info@maxpower.com.pk', desc: 'Commercial solar turnkey EPC contractor with thousands of installed MWs.', web: 'https://maxpower.com.pk' },
      { name: 'Orient Solar Energy', rep: 'Mian Talat', email: 'solar@orient.com.pk', desc: 'Tier-1 monocrystalline panels, off-grid pumping systems, and inverters.', web: 'https://orientsolar.com.pk' },
      { name: 'Premier Energy Pakistan', rep: 'Daniyal Siddiqui', email: 'corporate@premierenergy.com.pk', desc: 'Solar net-metering services, industrial PPA models, and wind-solar hybrids.', web: 'https://premierenergy.com.pk' },
      { name: 'SkyElectric Private Limited', rep: 'Ashar Aziz', email: 'smart@skyelectric.com', desc: 'AI-driven Smart Energy Systems with integrated cloud energy dispatch.', web: 'https://skyelectric.com' },
      { name: 'Ginlong Solis Inverters PK', rep: 'Yiming Wang', email: 'solis.pk@ginlong.com', desc: 'Single-phase and three-phase grid-tied string inverters for rooftop solar.', web: 'https://ginlong.com' },
      { name: 'Canadian Solar Pakistan', rep: 'Dr. Shawn Qu', email: 'sales.pk@csisolar.com', desc: 'Bifacial solar panels and utility utility-grade energy storage solutions.', web: 'https://csisolar.com' },
      { name: 'Trina Solar Middle East & PK', rep: 'Gao Jifan', email: 'trina.pk@trinasolar.com', desc: 'Vertex 700W+ ultra-high power modules with 210mm silicon wafers.', web: 'https://trinasolar.com' }
    ],
    sessions: [
      { title: 'Keynote: Scaling Clean Energy Transition in Pakistan', speaker: 'Shah Jahan Mirza (PPIB)', loc: 'Solar Summit Hall', desc: 'Frameworks for competitive bidding in utility solar and wheeling tariffs.', offsetHours: 1 },
      { title: 'Commercial & Industrial (C&I) Net Metering and PPA Finance', speaker: 'Khurram Lalani', loc: 'Green Energy Stage', desc: 'Structuring zero-capex solar contracts for textile and cement complexes.', offsetHours: 3 },
      { title: 'N-Type TOPCon vs HJT Cell Technologies: Levelized Cost of Energy', speaker: 'Dr. Faraz Ahmed', loc: 'Tech Innovations Lab', desc: 'Bifaciality gains and temperature coefficients in high-irradiance deserts.', offsetHours: 5 },
      { title: 'Battery Energy Storage Systems (BESS) for Grid Stability', speaker: 'Engr. Zeeshan Hafeez', loc: 'Solar Summit Hall', desc: 'Peak shaving, frequency regulation, and microgrid blackstart capability.', offsetHours: 7 },
      { title: 'Solar Tubewells & Agri-Photovoltaics: Revolutionizing Farming', speaker: 'Dr. M. Ashfaq', loc: 'Green Energy Stage', desc: 'Replacing diesel pumps with variable frequency drive solar water pumps.', offsetHours: 25 },
      { title: 'Dust Mitigation, Robotic Cleaning & O&M in Harsh Climates', speaker: 'Omer Farooq', loc: 'Tech Innovations Lab', desc: 'Waterless autonomous cleaning robots maximizing solar output in dry provinces.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'PVSyst Solar Yield Simulation & Shade Analysis Masterclass', instructor: 'Engr. Bilal Asad', loc: 'Solar Design Suite', cat: 'Technical', desc: 'Modeling horizon shading, inverter clipping, and albedo reflectance factors.' },
      { title: 'High-Voltage DC Solar Cable Sizing & Fire Safety Standards', instructor: 'Engr. Haris Jamal', loc: 'Safety Testing Lab', cat: 'Technical', desc: 'Arc fault circuit interrupters (AFCI) and rapid shutdown compliance.' }
    ]
  },
  {
    title: 'Beauty & Fitness Asia',
    location: 'Karachi Expo Centre, Karachi',
    category: 'Other',
    theme: 'Health & Wellness',
    date: new Date('2027-03-28T09:00:00.000Z'),
    description: 'Cosmetics, salon equipment, fitness',
    bannerUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&h=400&fit=crop',
    exhibitors: [
      { name: 'Medora of London Pakistan', rep: 'Haroon Sheikh', email: 'sales@medora.com.pk', desc: 'Heritage cosmetic brand manufacturing lipsticks, nail enamels, and face makeup.', web: 'https://medora.com.pk' },
      { name: 'Saeed Ghani Natural & Herbal', rep: 'Muhammad Saeed Ghani', email: 'info@saeedghani.pk', desc: 'Pure botanical skincare, herbal hair oils, attars, and organic wellness remedies.', web: 'https://saeedghani.pk' },
      { name: 'Hemani Herbals Pakistan', rep: 'Zohair Hemani', email: 'info@hemanicherbals.com', desc: 'Natural oils, organic soaps, skincare cosmetics, and aromatherapy teas.', web: 'https://hemanicherbals.com' },
      { name: 'J. Fragrances & Cosmetics', rep: 'Junaid Jamshed Brand', email: 'cosmetics@junaidjamshed.com', desc: 'Artisanal oriental and french perfumery, mineral foundations, and color makeup.', web: 'https://junaidjamshed.com' },
      { name: 'WB by Hemani', rep: 'Waseem Badami', email: 'contact@wbhemani.com', desc: 'Organic beauty range, natural anti-aging serums, and wellness products.', web: 'https://wbhemani.com' },
      { name: 'Masarrat Misbah Makeup - Depilex', rep: 'Masarrat Misbah', email: 'info@masarratmakeup.com', desc: 'Halal certified, dermatology-tested liquid foundations and bridal makeup.', web: 'https://masarratmakeup.com' },
      { name: 'Swiss Arabian Perfumes Pakistan', rep: 'Hussein Adam Ali', email: 'info.pk@swissarabian.com', desc: 'Luxury artisanal oud, dehn el oud, and bespoke perfume oils.', web: 'https://swissarabian.com' },
      { name: 'L’Oréal Pakistan', rep: 'Qawi Naseer', email: 'contact@loreal.com.pk', desc: 'Global beauty leader: professional salon hair care, dermo-cosmetics, and styling.', web: 'https://loreal.com' },
      { name: 'Unilever Personal Care Pakistan', rep: 'Amir Paracha', email: 'care.pk@unilever.com', desc: 'Household personal beauty brands: Dove, Sunsilk, Lux, and Pond’s skincare.', web: 'https://unilever.pk' },
      { name: 'BeCosmetic International', rep: 'Dr. Tariq Mahmood', email: 'sales@becosmetics.pk', desc: 'Cosmeceutical grade peptide serums, hyaluronic moisturizers, and sunscreens.', web: 'https://becosmetics.pk' },
      { name: 'Bodybrics Activewear & Fitness', rep: 'Hamza Tariq', email: 'support@bodybrics.com', desc: 'High-performance gym activewear, seamless compression leggings, and athletic wear.', web: 'https://bodybrics.com' },
      { name: 'Shapes Health & Fitness Clubs', rep: 'Khawaja Nadeem', email: 'info@shapes.com.pk', desc: 'Premier fitness franchise offering strength conditioning, functional training, and spas.', web: 'https://shapes.com.pk' },
      { name: 'Struct Gym Equipment Pakistan', rep: 'Noman Butt', email: 'sales@structequipment.pk', desc: 'Commercial selectorized weight machines, power racks, and Olympic barbells.', web: 'https://structequipment.pk' },
      { name: 'Matrix Fitness Pakistan', rep: 'Jason Lo', email: 'matrix.pk@johnsonfitness.com', desc: 'Commercial cardiovascular treadmills, ascent trainers, and connected gym tech.', web: 'https://matrixfitness.com' }
    ],
    sessions: [
      { title: 'The Clean Beauty Revolution: Halal & Organic Certification', speaker: 'Dr. Ayesha Mian', loc: 'Beauty Arena Stage', desc: 'Formulating without parabens, sulfates, and animal-derived stearates.', offsetHours: 1 },
      { title: 'Biomechanics of Hypertrophy & Safe Resistance Training', speaker: 'Coach Bilal Shahid', loc: 'Fitness Pavilion', desc: 'Joint load optimization, eccentric contractions, and athletic longevity.', offsetHours: 3 },
      { title: 'Aesthetic Dermatology: Laser Modalities & Chemical Peels', speaker: 'Dr. Khurram Mushir', loc: 'Cosmeceutical Theatre', desc: 'Treating hyperpigmentation and acne scarring safely on South Asian Fitzpatrick types.', offsetHours: 5 },
      { title: 'Building a D2C Beauty Brand in Pakistan: Logistics & TikTok Marketing', speaker: 'Zainab Qayyum', loc: 'Beauty Arena Stage', desc: 'Influencer swatch campaigns and packaging designs driving viral checkouts.', offsetHours: 7 },
      { title: 'Sports Nutrition: Protein Quality, Creatine & Hydration Science', speaker: 'Dr. Maria Hameed', loc: 'Fitness Pavilion', desc: 'Evidence-based supplementation for endurance and competitive bodybuilding.', offsetHours: 25 },
      { title: 'Salon & Spa Sanitization Protocols and Tool Autoclaving', speaker: 'Samina Bilgrami', loc: 'Cosmeceutical Theatre', desc: 'Preventing microbial contamination in high-volume beauty salons.', offsetHours: 28 }
    ],
    workshops: [
      { title: 'Masterclass: High-Definition Bridal Makeup & Airbrush Techniques', instructor: 'Nabila Maqsood', loc: 'Makeup Studio 1', cat: 'Creative', desc: 'Color correction, contouring under warm tungsten lights, and setting sprays.' },
      { title: 'Olympic Weightlifting Technique: Clean & Jerk Workshop', instructor: 'Coach Farhan Butt', loc: 'Fitness Platform A', cat: 'Professional Development', desc: 'Bar path kinematics, hip extension, and wrist turnover under heavy loads.' }
    ]
  }
];

// Sample attendee first & last names for Pakistani context
const FIRST_NAMES = [
  'Muhammad', 'Ahmed', 'Usman', 'Ali', 'Bilal', 'Hamza', 'Farhan', 'Zubair', 'Hassan', 'Omer',
  'Ayesha', 'Fatima', 'Zainab', 'Sana', 'Maryam', 'Hira', 'Mahnoor', 'Khadija', 'Sadia', 'Anum',
  'Tariq', 'Kashif', 'Waqas', 'Junaid', 'Raza', 'Imran', 'Kamran', 'Shoaib', 'Faisal', 'Naveed'
];

const LAST_NAMES = [
  'Khan', 'Sheikh', 'Malik', 'Ahmed', 'Qureshi', 'Siddiqui', 'Chaudhry', 'Mirza', 'Raza', 'Butt',
  'Bhatti', 'Farooqi', 'Hashmi', 'Abbasi', 'Niazi', 'Ansari', 'Shah', 'Memon', 'Zia', 'Tariq'
];

async function runSeed() {
  console.log('====================================================');
  console.log('🚀 EVENTSPHERE: FRESH SHOWCASE SEED SCRIPT');
  console.log('====================================================');

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('❌ Error: MONGO_URI is not set in environment or .env!');
    process.exit(1);
  }

  console.log('Connecting to database...');
  await mongoose.connect(mongoUri);
  console.log('✅ Connected to MongoDB Atlas successfully.');

  // 1. WIPE EVERYTHING: FULL ZERO START
  console.log('\n--- STEP 1: Wiping all collections (Full Zero Start) ---');
  await Promise.all([
    User.deleteMany({}),
    Expo.deleteMany({}),
    Booth.deleteMany({}),
    Ticket.deleteMany({}),
    Session.deleteMany({}),
    Workshop.deleteMany({}),
    Inquiry.deleteMany({}),
    Message.deleteMany({}),
    Document.deleteMany({}),
    Feedback.deleteMany({}),
    Analytics.deleteMany({}),
    Inventory.deleteMany({}),
    RegistryLog.deleteMany({})
  ]);
  console.log('✅ All collections wiped to 0.');

  // 2. SEED PRESENTER ACCOUNTS
  console.log('\n--- STEP 2: Creating 3 Presenter Accounts ---');
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const exhibitorPasswordHash = await bcrypt.hash('Exhibitor@123', 10);
  const attendeePasswordHash = await bcrypt.hash('Attendee@123', 10);
  const commonDemoPasswordHash = await bcrypt.hash('Demo@123', 10);

  const adminDemo = await User.create({
    name: 'Admin Demo',
    email: 'admin.demo@example.com',
    password: adminPasswordHash,
    role: 'admin',
    docStatus: 'approved'
  });

  const exhibitorDemo = await User.create({
    name: 'Sara Tariq',
    email: 'exhibitor.demo@example.com',
    password: exhibitorPasswordHash,
    role: 'exhibitor',
    companyDetails: {
      companyName: 'NovaTech Solutions',
      description: 'IT hardware and smart-devices exhibitor. Headquarters: Shahrah-e-Faisal, Karachi, Pakistan',
      logoUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=200&h=200&fit=crop'
    },
    contactInfo: {
      phone: '+92 300-1234567',
      website: 'https://novatech.example.com'
    },
    docStatus: 'approved',
    createdBy: adminDemo._id
  });

  const attendeeDemo = await User.create({
    name: 'Ali Hamza',
    email: 'attendee.demo@example.com',
    password: attendeePasswordHash,
    role: 'attendee',
    docStatus: 'approved'
  });

  console.log('✅ Created Admin Presenter:     admin.demo@example.com / Admin@123');
  console.log('✅ Created Exhibitor Presenter: exhibitor.demo@example.com / Exhibitor@123');
  console.log('✅ Created Attendee Presenter:  attendee.demo@example.com / Attendee@123');

  // 3. SEED 10 EXPOS AND RELATED RECORDS
  console.log('\n--- STEP 3: Seeding 10 Real Pakistani Expos & Ecosystem ---');

  for (let eIndex = 0; eIndex < EXPO_DEFINITIONS.length; eIndex++) {
    const expoDef = EXPO_DEFINITIONS[eIndex];
    console.log(`\n[${eIndex + 1}/10] Processing Expo: "${expoDef.title}" (${expoDef.location})...`);

    // Create Expo document
    const expo = await Expo.create({
      title: expoDef.title,
      description: expoDef.description,
      date: expoDef.date,
      location: expoDef.location,
      category: expoDef.category,
      theme: expoDef.theme,
      bannerUrl: expoDef.bannerUrl,
      admin: adminDemo._id,
      totalBooths: 50,
      boothLayout: [] // will populate matching 50 booths
    });

    // Seed 14 exhibitor companies for this expo (Sara Tariq is the first exhibitor for ITCN Asia)
    const expoExhibitors = [];
    if (eIndex === 0) {
      expoExhibitors.push(exhibitorDemo);
    }

    for (let c = 0; c < expoDef.exhibitors.length; c++) {
      const comp = expoDef.exhibitors[c];
      const exhUser = await User.create({
        name: comp.rep,
        email: comp.email,
        password: commonDemoPasswordHash,
        role: 'exhibitor',
        companyDetails: {
          companyName: comp.name,
          description: comp.desc,
          logoUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(comp.name)}`
        },
        contactInfo: {
          phone: `+92 3${Math.floor(10 + Math.random() * 89)}-${Math.floor(1000000 + Math.random() * 9000000)}`,
          website: comp.web
        },
        docStatus: 'approved',
        createdBy: adminDemo._id
      });
      expoExhibitors.push(exhUser);
    }
    // We now have 14 distinct exhibitors for this expo

    // Seed 30 attendee users for this expo
    const expoAttendees = [];
    for (let a = 0; a < 30; a++) {
      const fName = FIRST_NAMES[(eIndex * 3 + a) % FIRST_NAMES.length];
      const lName = LAST_NAMES[(eIndex * 7 + a) % LAST_NAMES.length];
      const email = `attendee.e${eIndex + 1}.${a + 1}.${fName.toLowerCase()}.${lName.toLowerCase()}@example.com`;
      const attUser = await User.create({
        name: `${fName} ${lName}`,
        email: email,
        password: commonDemoPasswordHash,
        role: 'attendee',
        docStatus: 'approved'
      });
      expoAttendees.push(attUser);
    }

    // Seed Tickets (25 of the 30 attendees get a ticket for this expo; and Ali Hamza gets tickets for expos 1, 2, 4, 8, 9)
    const ticketDocs = [];
    for (let t = 0; t < 25; t++) {
      ticketDocs.push({
        expo: expo._id,
        attendee: expoAttendees[t]._id,
        ticketType: t === 0 ? 'VIP' : t % 4 === 0 ? 'Student' : 'General'
      });
    }
    if ([0, 1, 3, 7, 8].includes(eIndex)) {
      ticketDocs.push({
        expo: expo._id,
        attendee: attendeeDemo._id,
        ticketType: eIndex === 0 ? 'VIP' : 'General'
      });
    }
    await Ticket.insertMany(ticketDocs);

    // Seed Booths: exactly 50 booths per expo
    // Distribution:
    // - 30 booths (1..30) claimed + approved (60%)
    // - 10 booths (31..40) claimed + pending/reserved (20%)
    // - 10 booths (41..50) available (20%)
    const boothDocs = [];
    const layoutEntries = [];

    for (let bNum = 1; bNum <= 50; bNum++) {
      if (bNum <= 30) {
        // Claimed + Approved
        // Assign to exhibitors in round-robin fashion (Booths 1 & 2 in ITCN Asia go to Sara Tariq)
        let assignedExhibitor;
        if (eIndex === 0 && (bNum === 1 || bNum === 2)) {
          assignedExhibitor = exhibitorDemo;
        } else {
          assignedExhibitor = expoExhibitors[(bNum - 1) % expoExhibitors.length];
        }

        // Add 2-3 staff members to selected approved booths (every 2nd approved booth)
        const staffMembers = [];
        if (bNum % 2 === 1) {
          const s1FName = FIRST_NAMES[(bNum * 3) % FIRST_NAMES.length];
          const s1LName = LAST_NAMES[(bNum * 2) % LAST_NAMES.length];
          const s2FName = FIRST_NAMES[(bNum * 5) % FIRST_NAMES.length];
          const s2LName = LAST_NAMES[(bNum * 4) % LAST_NAMES.length];

          staffMembers.push({
            name: `${s1FName} ${s1LName}`,
            email: `${s1FName.toLowerCase()}.${s1LName.toLowerCase()}@${assignedExhibitor.companyDetails.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.pk`,
            designation: 'Booth Manager'
          });
          staffMembers.push({
            name: `${s2FName} ${s2LName}`,
            email: `${s2FName.toLowerCase()}.${s2LName.toLowerCase()}@${assignedExhibitor.companyDetails.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.pk`,
            designation: 'Technical Representative'
          });

          if (bNum % 4 === 1) {
            const s3FName = FIRST_NAMES[(bNum * 7) % FIRST_NAMES.length];
            const s3LName = LAST_NAMES[(bNum * 6) % LAST_NAMES.length];
            staffMembers.push({
              name: `${s3FName} ${s3LName}`,
              email: `${s3FName.toLowerCase()}.${s3LName.toLowerCase()}@${assignedExhibitor.companyDetails.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.pk`,
              designation: 'Product Specialist'
            });
          }
        }

        boothDocs.push({
          expoId: expo._id,
          exhibitor: assignedExhibitor._id,
          companyName: assignedExhibitor.companyDetails.companyName,
          companyLogo: assignedExhibitor.companyDetails.logoUrl,
          description: `Premier exhibition showcase for ${assignedExhibitor.companyDetails.companyName}. Live product demonstrations and technical briefings.`,
          boothNumber: bNum,
          staffMembers: staffMembers,
          status: 'approved'
        });

        layoutEntries.push({
          boothNumber: String(bNum),
          status: 'occupied',
          assignedTo: assignedExhibitor._id
        });
      } else if (bNum <= 40) {
        // Claimed + Pending / Reserved
        const assignedExhibitor = expoExhibitors[(bNum - 1) % expoExhibitors.length];
        const isReserved = bNum % 2 === 0;

        boothDocs.push({
          expoId: expo._id,
          exhibitor: assignedExhibitor._id,
          companyName: assignedExhibitor.companyDetails.companyName,
          companyLogo: assignedExhibitor.companyDetails.logoUrl,
          description: `Booth reservation undergoing documentation and validation review for ${assignedExhibitor.companyDetails.companyName}.`,
          boothNumber: bNum,
          staffMembers: [],
          status: isReserved ? 'reserved' : 'pending'
        });

        layoutEntries.push({
          boothNumber: String(bNum),
          status: 'reserved',
          assignedTo: assignedExhibitor._id
        });
      } else {
        // Available / Vacant
        boothDocs.push({
          expoId: expo._id,
          exhibitor: null,
          companyName: 'Available',
          companyLogo: '',
          description: 'Prime exhibition space available for reservation. High foot-traffic hall location.',
          boothNumber: bNum,
          staffMembers: [],
          status: 'available'
        });

        layoutEntries.push({
          boothNumber: String(bNum),
          status: 'available',
          assignedTo: null
        });
      }
    }

    const createdBooths = await Booth.insertMany(boothDocs);

    // Update Expo with the finalized boothLayout
    expo.boothLayout = layoutEntries;
    await expo.save();

    // Link Sara Tariq's boothId in her user record if this is ITCN Asia
    if (eIndex === 0) {
      const saraBooth = createdBooths.find(b => b.boothNumber === 1);
      if (saraBooth) {
        await User.findByIdAndUpdate(exhibitorDemo._id, { boothId: saraBooth._id });
      }
    }

    // Seed Sessions (6 Sessions per expo across daytime hours: 9:00 AM - 5:00 PM)
    const sessionDocs = expoDef.sessions.map((s, sIndex) => {
      // Sessions 0..3 on Day 1 (9:00, 11:00, 13:30, 15:30); Sessions 4..5 on Day 2 (10:00, 14:00)
      const dayOffset = sIndex < 4 ? 0 : 1;
      const hourOffsets = [9, 11, 13.5, 15.5, 10, 14];
      const hour = hourOffsets[sIndex] ?? 9;
      const hourInt = Math.floor(hour);
      const minInt = Math.round((hour - hourInt) * 60);

      const expoDate = new Date(expo.date);
      const start = new Date(Date.UTC(
        expoDate.getUTCFullYear(),
        expoDate.getUTCMonth(),
        expoDate.getUTCDate() + dayOffset,
        hourInt,
        minInt,
        0
      ));
      const end = new Date(start.getTime() + 90 * 60 * 1000); // 90 mins duration
      return {
        expoId: expo._id,
        title: s.title,
        speaker: s.speaker,
        location: s.loc,
        description: s.desc,
        startTime: start,
        endTime: end
      };
    });
    await Session.insertMany(sessionDocs);

    // Seed Workshops (2 Workshops per expo during daytime: 10:00 AM - 12:00 PM & 2:00 PM - 4:00 PM)
    const workshopDocs = expoDef.workshops.map((w, wIndex) => {
      const workshopHour = wIndex === 0 ? 10 : 14;
      const expoDate = new Date(expo.date);
      const start = new Date(Date.UTC(
        expoDate.getUTCFullYear(),
        expoDate.getUTCMonth(),
        expoDate.getUTCDate(),
        workshopHour,
        0,
        0
      ));
      const end = new Date(start.getTime() + 120 * 60 * 1000); // 2 hours
      return {
        expoId: expo._id,
        title: w.title,
        description: w.desc,
        instructor: w.instructor,
        startTime: start,
        endTime: end,
        location: w.loc,
        capacity: 50,
        maxAttendees: 50,
        registeredAttendees: [expoAttendees[wIndex * 3]._id, expoAttendees[wIndex * 3 + 1]._id],
        category: w.cat || 'Technical',
        level: 'Intermediate',
        status: 'upcoming',
        createdBy: adminDemo._id
      };
    });
    await Workshop.insertMany(workshopDocs);

    // Seed Inquiries (5 inquiries per expo from attendees to approved booths)
    const approvedBooths = createdBooths.filter(b => b.status === 'approved' && b.exhibitor);
    const inquiryDocs = [];
    const INQUIRY_MESSAGES = [
      'Hello, could you share your comprehensive product catalogue and technical pricing sheet for the upcoming fiscal quarter?',
      'We are looking for enterprise integration partners in Pakistan. Can we schedule a 15-minute B2B meeting at your booth?',
      'Does your solution offer compliance with national regulatory and data residency mandates?',
      'Are you offering live hardware demonstrations or sandbox trials during Day 2 of the exhibition?',
      'We would like to explore dealership and regional distribution opportunities in Punjab and Sindh.'
    ];

    for (let inq = 0; inq < 5; inq++) {
      const targetBooth = approvedBooths[inq % approvedBooths.length];
      const senderAttendee = inq === 0 && eIndex === 0 ? attendeeDemo : expoAttendees[inq];

      inquiryDocs.push({
        senderName: senderAttendee.name,
        senderEmail: senderAttendee.email,
        sender: senderAttendee._id,
        exhibitorId: targetBooth.exhibitor,
        recipient: targetBooth.exhibitor,
        boothId: targetBooth._id,
        message: INQUIRY_MESSAGES[inq],
        status: inq === 0 ? 'resolved' : 'open',
        type: 'attendee-inquiry',
        messageType: inq % 2 === 0 ? 'partnership' : 'general',
        isRead: inq === 0,
        conversationId: `conv_e${eIndex + 1}_inq${inq + 1}`,
        lastMessage: INQUIRY_MESSAGES[inq]
      });
    }
    await Inquiry.insertMany(inquiryDocs);

    console.log(`   ✓ 50 Booths (30 Approved, 10 Pending/Reserved, 10 Available)`);
    console.log(`   ✓ 14 Exhibitors + 30 Attendees + ${ticketDocs.length} Tickets`);
    console.log(`   ✓ 6 Sessions + 2 Workshops + 5 Inquiries`);
  }

  // 4. PRINT FINAL COUNT SUMMARY FROM DATABASE
  console.log('\n====================================================');
  console.log('📊 DATABASE COUNT SUMMARY (LIVE MONGO QUERIES)');
  console.log('====================================================');

  const totalUsers = await User.countDocuments({});
  const adminUsers = await User.countDocuments({ role: 'admin' });
  const exhibitorUsers = await User.countDocuments({ role: 'exhibitor' });
  const attendeeUsers = await User.countDocuments({ role: 'attendee' });

  const totalExpos = await Expo.countDocuments({});

  const totalBooths = await Booth.countDocuments({});
  const approvedBooths = await Booth.countDocuments({ status: 'approved' });
  const pendingBooths = await Booth.countDocuments({ status: 'pending' });
  const reservedBooths = await Booth.countDocuments({ status: 'reserved' });
  const availableBooths = await Booth.countDocuments({ status: 'available' });

  // Calculate total staff embedded across all booths
  const allBoothsWithStaff = await Booth.find({ 'staffMembers.0': { $exists: true } }, 'staffMembers');
  const totalStaff = allBoothsWithStaff.reduce((sum, b) => sum + (b.staffMembers?.length || 0), 0);

  const totalTickets = await Ticket.countDocuments({});
  const totalSessions = await Session.countDocuments({});
  const totalWorkshops = await Workshop.countDocuments({});
  const totalInquiries = await Inquiry.countDocuments({});

  console.log(`Users:                ${totalUsers} total`);
  console.log(`  - Admins:           ${adminUsers}`);
  console.log(`  - Exhibitors:       ${exhibitorUsers}`);
  console.log(`  - Attendees:        ${attendeeUsers}`);
  console.log(`Expos:                ${totalExpos}`);
  console.log(`Booths:               ${totalBooths} total (exactly 50 per expo)`);
  console.log(`  - Approved:         ${approvedBooths} (60.0%)`);
  console.log(`  - Pending/Reserved: ${pendingBooths + reservedBooths} (${pendingBooths} pending, ${reservedBooths} reserved) (20.0%)`);
  console.log(`  - Available:        ${availableBooths} (20.0%)`);
  console.log(`Staff Members:        ${totalStaff} across approved booths`);
  console.log(`Tickets:              ${totalTickets}`);
  console.log(`Sessions:             ${totalSessions} (plus ${totalWorkshops} Workshops)`);
  console.log(`Inquiries:            ${totalInquiries}`);
  console.log('====================================================');

  console.log('\nPresenter Logins:');
  console.log('  Admin:     admin.demo@example.com / Admin@123');
  console.log('  Exhibitor: exhibitor.demo@example.com / Exhibitor@123 (NovaTech Solutions, ITCN Asia Booths #1 & #2)');
  console.log('  Attendee:  attendee.demo@example.com / Attendee@123');

  await mongoose.disconnect();
  console.log('\n✅ Database disconnected. Showcase seed completed successfully!\n');
}

runSeed().catch((err) => {
  console.error('\n❌ SEED FAILED WITH ERROR:', err);
  process.exit(1);
});
