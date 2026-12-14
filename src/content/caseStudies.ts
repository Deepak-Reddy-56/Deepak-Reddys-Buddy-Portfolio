/** Case studies curated from repository READMEs, architecture notes and source trees.
 * These are logical system views, not automatically generated dependency graphs
 * or claims that the services are currently deployed. */
export type SystemNode = { id:string; title:string; layer:string; detail:string; path:string; col:number; row:number };
export type SystemEdge = { from:string; to:string; label:string };
export type CaseStudy = {
  branch:string; tagline:string; problem:string; solution:string; context:string;
  decisions:{title:string; text:string}[]; outcome:string; limitation?:string;
  nodes:SystemNode[]; edges:SystemEdge[]; trace:{node:string; text:string}[];
};
const n=(id:string,title:string,layer:string,detail:string,path:string,col:number,row:number):SystemNode=>({id,title,layer,detail,path,col,row});
const e=(from:string,to:string,label:string):SystemEdge=>({from,to,label});
const t=(node:string,text:string)=>({node,text});
const d=(title:string,text:string)=>({title,text});

export const caseStudies: Record<string,CaseStudy> = {
 'secure-bms-provenance': {
  branch:'main',tagline:'A verifiable chain of custody for battery components.',
  problem:'A component changes hands several times before assembly. Disconnected records make it difficult to verify its origin, certification and current custody.',
  solution:'A role-based lifecycle application records operational events on a permissioned Hyperledger Fabric ledger. A separate operational database supports account management and configuration, while chaincode controls valid lifecycle transitions.',
  context:'Five-person university team project. The repository credits Deepak as a contributor; the architecture below describes the shared implementation.',
  decisions:[
   d('Ledger as lifecycle authority','The six stages run from manufactured to assembled. Chaincode checks permissions and valid transitions instead of trusting the browser.'),
   d('Separate operational data','MongoDB stores users, sessions and registries; the Fabric network records component provenance. This keeps account administration separate from ledger history.'),
   d('Traceable identities','Operational roles map to configured Fabric identities. Auditors have read-only access, and the administrator manages provisioning and registries.')
  ],
  outcome:'The documented implementation covers registration, certification, shipment, receipt, custody transfer, assembly and transaction evidence. The repository documents testing with Fabric 2.5.16 and Fabric CA 1.5.17.',
  limitation:'The documented setup maps one provisioned account to each configured operational identity. The local Fabric test network is not a production deployment.',
  nodes:[
   n('ui','Role dashboards','React / Vite','Role-specific views for lifecycle actions and audit history.','frontend/src/App.tsx',0,0),
   n('api','HTTP API','Node.js','Session verification, authorization, validation and lifecycle endpoints.','backend/server.js',1,0),
   n('gateway','Fabric gateway','Integration','Uses configured Fabric identities to submit and query network transactions.','backend/fabricGateway.js',2,0),
   n('mongo','MongoDB Atlas','Operational data','Users, sessions, component types and location registries.','backend/db/mongo.js',1,1),
   n('contract','BMS chaincode','Smart contract','Enforces lifecycle and role rules within the Fabric network.','chaincode/javascript/lib/bmsContract.js',2,1),
   n('ledger','Permissioned ledger','Fabric peers / orderer','Persists transaction history and provenance evidence.','README.md',2,2)
  ],edges:[e('ui','api','REST + session cookie'),e('api','mongo','Account / registry data'),e('api','gateway','Submit or query'),e('gateway','contract','Fabric transaction'),e('contract','ledger','Validate and record')],
  trace:[t('ui','A manufacturer or another authorized participant starts a lifecycle action.'),t('api','The backend checks the session and requested operation.'),t('mongo','Operational identities and configured registry values support the request.'),t('gateway','The backend uses the appropriate Fabric identity.'),t('contract','Chaincode validates the role and lifecycle transition.'),t('ledger','An accepted transaction becomes part of the component’s traceable history.')]
 },
 'vroom': {
  branch:'main',tagline:'Rental operations with the backend in control.',
  problem:'A rental platform must avoid overlapping reservations and keep pricing, availability, staff permissions and vehicle handovers consistent across different interfaces.',
  solution:'Vroom uses a React frontend for customers, branch staff and administrators, backed by an Express API and MongoDB. The server owns the booking lifecycle and return settlement.',
  context:'University automotive / mobility project. The technical account follows the repository README and architecture document.',
  decisions:[d('Availability is a server rule','The API checks requested intervals against active reservations and returns SOLD_OUT if no vehicles remain.'),d('Branch-scoped operations','Server-side role checks restrict staff to assigned branches and customers to their own bookings.'),d('Return settlement','Pickup and return readings drive excess-kilometre and fuel calculations, with damages entered at return.')],
  outcome:'The repository documents availability, booking, cancellation, inspection, settlement and reporting flows, with a Postman collection for integrated requests.',
  nodes:[n('ui','Three portals','React','Customer rentals, branch staff operations and administration.','frontend/src/main.jsx',0,0),n('api','Express API','Node.js','REST requests enter the active server_v2 implementation.','backend/server_v2.js',1,0),n('auth','Auth / branch scope','JWT / bcrypt','Server-side identity, role and ownership checks.','backend/server_v2.js',2,0),n('rules','Rental rules','Business logic','Availability, overlap protection, booking transitions and settlement.','backend/server_v2.js',1,1),n('db','MongoDB','Mongoose','Stores fleet, branches, bookings and supporting operational records.','docs/architecture.md',1,2)],
  edges:[e('ui','api','REST / JSON'),e('api','auth','Authorize'),e('auth','rules','Authorized operation'),e('rules','db','Query / persist')],
  trace:[t('ui','A customer requests a vehicle for a pickup and return interval.'),t('api','The request reaches the rental API.'),t('auth','Identity and role scope are checked for protected operations.'),t('rules','The backend applies overlap and availability rules.'),t('db','Booking information is persisted when the request succeeds.')]
 },
 'lotlens': {
  branch:'main',tagline:'Manufacturing investigations that learn from past defects.',
  problem:'Quality teams can lose useful knowledge from earlier failure investigations, especially when successful and unsuccessful corrective actions live in disconnected records.',
  solution:'LotLens combines canonical case records with Hindsight memory. The investigation orchestrator retrieves candidate historical cases, validates them against SQL records and synthesizes evidence for human review.',
  context:'Development build; the first investigation vertical slice is merged. The architecture decision brief explicitly describes the current baseline.',
  decisions:[d('Canonical evidence first','SQL remains authoritative. Recalled case IDs are checked against canonical records before display.'),d('One modular backend','The initial implementation uses a FastAPI modular monolith and an isolated Hindsight adapter rather than multiple autonomous agents.'),d('Human verification','Engineers choose corrective actions and QA verifies outcomes; model output does not autonomously close cases.')],
  outcome:'The repository reports 29 passing backend tests in GitHub Actions and a successful frontend build, using deterministic memory test doubles where appropriate.',
  limitation:'Authentication, organization isolation, migrations and broader evaluation remain documented production-readiness gaps. Demo records are synthetic.',
  nodes:[n('ui','Investigation UI','React / TypeScript','Select a case and review evidence, actions and verification.','frontend/src/App.tsx',0,0),n('api','Case API','FastAPI','Case intake, investigation and QA endpoints.','backend/app/routers/cases.py',1,0),n('agent','Investigation service','Orchestrator','Retrieves candidate IDs, validates evidence and coordinates synthesis.','backend/app/services/investigation_service.py',1,1),n('memory','Hindsight adapter','Derived memory','Async recall, reflect and retain operations; not the source of truth.','backend/app/services/hindsight_service.py',2,1),n('db','Canonical SQL','SQLAlchemy','Cases, actions, verifications and memory-sync state.','backend/app/models.py',0,1),n('qa','Human QA','Verification','Engineer-approved action and verification determine case status.','docs/ARCHITECTURE.md',1,2)],
  edges:[e('ui','api','Case request'),e('api','agent','Investigate'),e('agent','memory','Recall / reflect'),e('agent','db','Validate evidence'),e('agent','qa','Evidence-backed review'),e('qa','db','Verified outcome')],
  trace:[t('ui','Select a manufacturing case to investigate.'),t('api','The case endpoint starts investigation.'),t('agent','The orchestrator prepares the retrieval request.'),t('memory','Hindsight recalls historical experiences.'),t('db','Candidate IDs are validated against canonical records.'),t('qa','Evidence and synthesis inform an engineer’s action and QA verification.')]
 },
 'sentinellog': {
  branch:'main',tagline:'Security events made visible and actionable.',
  problem:'Repeated login failures and high-frequency attempts are hard to spot in raw logs, and manual IP blocking cannot respond consistently.',
  solution:'A FastAPI application records login activity, runs rule-based detection, applies IP blocking and exposes aggregated analytics in an admin console.',
  context:'Rule-based security log monitoring project. This is the documented application architecture, not a claim of enterprise-scale threat coverage.',
  decisions:[d('Explicit detection rules','The application detects brute-force and high-frequency login patterns with configurable rule logic rather than an opaque classifier.'),d('Enforcement at the boundary','Blocked IPs are checked by middleware, so enforcement is separate from dashboard presentation.'),d('Readable analytics','Pandas aggregations and Chart.js expose timelines, summaries and top sources.')],
  outcome:'The repository contains authentication, database, threat-detection and analytics test suites, along with synthetic seed data and an admin dashboard.',
  nodes:[n('ui','Login / admin console','HTML / JavaScript','Login forms, security charts, logs and IP controls.','frontend/admin_logs.html',0,0),n('api','FastAPI app','Middleware / routing','Checks blocked IPs and routes authentication and analytics requests.','app/main.py',1,0),n('auth','Auth + log services','Event capture','Authenticates users and records structured login events.','app/services/auth_service.py',2,0),n('detect','Threat detection','Rule engine','Evaluates suspicious activity patterns and triggers blocking.','app/services/threat_service.py',2,1),n('db','SQLite','Event storage','Stores logs, users, alerts and IP blocking records.','app/database/database.py',1,1),n('analytics','Analytics service','Pandas','Aggregates stored events for the admin dashboard.','app/services/analytics_service.py',0,1)],
  edges:[e('ui','api','HTTP request'),e('api','auth','Authenticate / log'),e('auth','detect','Evaluate attempts'),e('auth','db','Record activity'),e('detect','db','Alerts / IP block'),e('db','analytics','Aggregate events'),e('analytics','ui','Dashboard data')],
  trace:[t('ui','A login attempt is made.'),t('api','Middleware checks whether the source IP is already blocked.'),t('auth','Authentication and structured logging record the attempt.'),t('detect','Rule logic evaluates the activity.'),t('db','Alerts and blocking state are persisted as applicable.'),t('analytics','The dashboard can display aggregated activity.')]
 },
 'phishing-shield': {
  branch:'master',tagline:'Explain suspicious messages before acting on them.',
  problem:'Suspicious messages often combine social engineering with misleading links. Users need a quick, understandable assessment, not just a binary warning.',
  solution:'A browser-based analyzer extracts URLs and scores message heuristics. Optional Gemini analysis and a suggested safe reply supplement local checks.',
  context:'Small browser application. The current repository contains an HTML interface, stylesheet and JavaScript implementation.',
  decisions:[d('Local first','URL extraction, link checks and heuristic scoring run in JavaScript.'),d('Optional model analysis','The script can supplement the local assessment with Gemini and retry transient requests.'),d('Explain the result','The interface renders the risk level, link findings and reasons so a user can inspect the warning.')],
  outcome:'The implementation includes local heuristics, edit-distance link analysis, optional Gemini analysis and result rendering.',
  limitation:'The assessment is advisory. It does not prove a message or link is safe; do not paste sensitive messages into external AI services.',
  nodes:[n('ui','Message input','Browser UI','Accepts a pasted suspicious message.','index.html',0,0),n('local','Local analysis','JavaScript','Extracts URLs and evaluates message and link heuristics.','script.js',1,0),n('gemini','Gemini analysis','Optional external API','Adds a model-based analysis and can generate a safe reply.','script.js',2,0),n('result','Risk result','Presentation','Combines findings and presents a risk rating and reasons.','script.js',1,1)],
  edges:[e('ui','local','Message text'),e('local','gemini','Optional analysis'),e('local','result','Heuristic findings'),e('gemini','result','Model response')],
  trace:[t('ui','Paste a suspicious message.'),t('local','Extract URLs and evaluate local warning signs.'),t('gemini','When available, optional model analysis supplements the checks.'),t('result','Display the risk rating, findings and explanation.')]
 },
 'campuscopilot': {
  branch:'main',tagline:'A practical university assistant powered by classical algorithms.',
  problem:'Campus information is spread across events, fees, schedules and student records. Exact command matching makes simple assistants brittle when a user misspells a query.',
  solution:'CampusCopilot combines a fuzzy-matched assistant with Python data loading, analytics, algorithmic event optimization and visual outputs. The repository also contains a Flask web interface.',
  context:'Five-hour hackathon, team of five, as documented in the README.',
  decisions:[d('Typo-tolerant commands','Levenshtein distance helps resolve approximate keywords, alongside command dispatch.'),d('Algorithmic planning','The algorithm module includes greedy event selection, budget optimization and binary search.'),d('Data and presentation separated','CSV loading and pandas analysis are separate from the CLI, web templates and visualization modules.')],
  outcome:'The project includes a CLI, Flask routes, charts and an interactive Folium campus map, with example commands documented in the README.',
  nodes:[n('ui','CLI / web interface','Python / Flask','Accepts commands through the CLI and web chat.','app.py',0,0),n('chat','Intent dispatcher','Fuzzy matching','Matches commands and dispatches relevant handlers.','src/chatbot.py',1,0),n('algo','Algorithms','DSA','Levenshtein distance, event selection and search / optimization functions.','src/algorithms.py',2,0),n('data','Data loader','CSV / pandas','Loads student, finance, event and schedule datasets.','src/data_loader.py',1,1),n('analysis','Analytics','pandas','Transforms records into useful information and summaries.','src/analysis.py',2,1),n('visual','Visual outputs','Matplotlib / Folium','Creates charts and a campus map.','src/campus_map.py',1,2)],
  edges:[e('ui','chat','User command'),e('chat','algo','Match / optimize'),e('chat','data','Load relevant records'),e('data','analysis','DataFrames'),e('analysis','visual','Visualize'),e('visual','ui','Charts / map')],
  trace:[t('ui','Ask a campus-related question or request an optimized event plan.'),t('chat','Resolve the command and dispatch the handler.'),t('algo','Use the appropriate matching or planning algorithm.'),t('data','Load relevant data records.'),t('analysis','Produce the requested summary.'),t('visual','Generate a chart or map when the command calls for one.')]
 },
 'clara-co': {
  branch:'master',tagline:'An end-to-end fashion storefront.',
  problem:'A storefront must connect discovery, product details, cart and checkout with account access and administration, while remaining usable on phones.',
  solution:'Clara & Co. uses Next.js App Router and React for the shopping experience, with mobile-specific routes, server API routes, Firebase-backed order data and Cloudinary image uploads.',
  context:'E-commerce application. The map reflects the repository’s App Router pages and verified API source files.',
  decisions:[d('Separate mobile experience','Dedicated mobile routes support shopping, cart, checkout and account flows.'),d('Server-side order validation','The place-order route verifies authentication and looks up product prices from Firestore before creating an order.'),d('Media upload boundary','The upload route uses authorization checks before forwarding image uploads to Cloudinary.')],
  outcome:'The repository includes product, search, account, checkout, admin and mobile routes, plus server endpoints for products, orders, authorization and uploads.',
  nodes:[n('ui','Storefront','Next.js / React','Desktop and mobile product discovery and checkout routes.','app/shop/page.tsx',0,0),n('api','Order API','Next.js route','Verifies requests and retrieves authoritative product prices.','app/api/place-order/route.ts',1,0),n('auth','Auth checks','Server authorization','Verifies authentication for protected routes.','lib/authUtils.ts',2,0),n('db','Firestore','Firebase Admin','Product documents and order records used by the order API.','app/api/place-order/route.ts',1,1),n('upload','Upload API','Next.js route','Checks authorization and sends image uploads to Cloudinary.','app/api/upload-image/route.ts',0,1),n('media','Cloudinary','Image storage','External image upload destination.','app/api/upload-image/route.ts',0,2)],
  edges:[e('ui','api','Place order'),e('api','auth','Verify auth'),e('api','db','Read prices / create order'),e('ui','upload','Admin image upload'),e('upload','media','Upload image')],
  trace:[t('ui','A shopper submits checkout.'),t('api','The order endpoint receives the request.'),t('auth','The server verifies authentication.'),t('db','Product prices are retrieved and the order is written to Firestore.')]
 }
};
