export const DEFAULT_FEATURES = [
  { id:'sso',          name:'SSO & SAML Authentication',      difficulty:'Hard',     weeks:5, internal:false, enabled:true },
  { id:'crm-sf',       name:'Native CRM Sync (Salesforce)',   difficulty:'Hard',     weeks:6, internal:false, enabled:true },
  { id:'sandbox',      name:'Sandbox Mode',                   difficulty:'Hard',     weeks:7, internal:false, enabled:true },
  { id:'branding',     name:'Custom Branding',                difficulty:'Easy',     weeks:1, internal:false, enabled:true },
  { id:'crm-hub',      name:'Native CRM Sync (HubSpot)',      difficulty:'Moderate', weeks:4, internal:false, enabled:true },
  { id:'onboarding',   name:'Onboarding Automation',          difficulty:'Moderate', weeks:3, internal:false, enabled:true },
  { id:'perms',        name:'User Permissions',               difficulty:'Easy',     weeks:2, internal:false, enabled:true },
  { id:'slack',        name:'Slack Integration',              difficulty:'Easy',     weeks:2, internal:false, enabled:true },
  { id:'search',       name:'Better Search',                  difficulty:'Moderate', weeks:3, internal:false, enabled:true },
  { id:'ama',          name:'Ask-Me-Anything Data Chat',      difficulty:'Hard',     weeks:5, internal:false, enabled:true },
  { id:'ai-connector', name:'Universal AI Connector',         difficulty:'Hard',     weeks:6, internal:false, enabled:true },
  { id:'usage',        name:'Usage Tracker',                  difficulty:'Easy',     weeks:2, internal:false, enabled:true },
  { id:'workflow',     name:'Workflow App Connector',         difficulty:'Moderate', weeks:4, internal:false, enabled:true },
  { id:'tips',         name:'Guided Tips',                    difficulty:'Easy',     weeks:1, internal:false, enabled:true },
  { id:'setup',        name:'Automated Setup Assistant',      difficulty:'Hard',     weeks:5, internal:false, enabled:true },
];

let store = DEFAULT_FEATURES.map(f => ({...f}));
export const getFeatures   = () => store;
export const resetFeatures = () => { store = DEFAULT_FEATURES.map(f => ({...f})); };
