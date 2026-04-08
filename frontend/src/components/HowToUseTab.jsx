export default function HowToUseTab() {
  const sections = [
    {
      title: 'What this tool does',
      text: 'RoadmapIQ turns customer data into a prioritised feature roadmap. It helps product and engineering teams decide what to build next, based on renewal timelines, revenue at risk, churn risk, and customer urgency signals.',
    },
    {
      title: 'About this dataset',
      text: 'Pre-populated with mock data: over 3,000 feature requests from 1,000 unique customers across Enterprise, Mid-Market, and SMB segments. Each customer has an ARR, churn risk score (1 to 10), renewal date, and feature requests rated by urgency (Must-Have, Nice-to-Have, or Wishlist).',
    },
    {
      title: 'Analysis tab',
      text: 'Provides a suggested feature build order based on a blended ranking across three lenses: at-risk ARR, logo count, and customer urgency. Use the filters to narrow by renewal horizon, segment, and churn risk scope. The Gantt chart shows the suggested sequence and the "Why this order" section explains each feature\'s position. Use the Executive Summary button to generate a board-ready paragraph.',
    },
    {
      title: 'Cross-lens tab',
      text: 'Answers six specific strategic questions using the same dataset. Each question ranks features through a different lens and shows the result as a bar chart and build sequence. The comparison table at the top shows how features rank across all six questions at once.',
    },
    {
      title: 'Raw Data tab',
      text: 'Lets you explore the underlying dataset directly. Filter by segment, feature, or customer name, sort by any column, and inspect the individual rows that drive the analysis.',
    },
  ];

  return (
    <div className="howtouse-layout">
      <div className="howtouse-inner">
        <h1 className="howtouse-title">How to use RoadmapIQ</h1>
        <p className="howtouse-subtitle">A quick guide to getting the most out of this tool.</p>
        <div className="howtouse-grid">
          {sections.map((s, i) => (
            <div key={s.title} className="howtouse-card">
              <div className="howtouse-card-num">0{i + 1}</div>
              <div className="howtouse-card-title">{s.title}</div>
              <div className="howtouse-card-text">{s.text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
