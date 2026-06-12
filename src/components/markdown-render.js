// Web Component: Markdown 内容渲染（集成 marked.js）
export class MarkdownRender extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  static get observedAttributes() {
    return ["content"];
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const content = this.getAttribute("content") || "";
    const html = window.marked?.parse(content) || content;
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        .md-body {
          font-size: 14px; line-height: 1.8; color: #333;
          word-break: break-word;
        }
        .md-body h1 { font-size: 20px; margin: 16px 0 8px; border-bottom: 2px solid #1a56db; padding-bottom: 4px; }
        .md-body h2 { font-size: 17px; margin: 14px 0 6px; color: #1a56db; }
        .md-body h3 { font-size: 15px; margin: 12px 0 4px; }
        .md-body p { margin: 6px 0; }
        .md-body ul, .md-body ol { padding-left: 20px; margin: 6px 0; }
        .md-body li { margin: 4px 0; }
        .md-body blockquote { border-left: 3px solid #1a56db; padding: 4px 12px; margin: 8px 0; background: #f0f4ff; border-radius: 0 4px 4px 0; }
        .md-body code { background: #f0f0f0; padding: 1px 5px; border-radius: 3px; font-size: 13px; }
        .md-body pre { background: #f5f5f5; padding: 12px; border-radius: 6px; overflow-x: auto; }
        .md-body pre code { background: none; padding: 0; }
        .md-body table { border-collapse: collapse; width: 100%; margin: 8px 0; }
        .md-body th, .md-body td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; }
        .md-body th { background: #f0f4ff; }
        .md-body a { color: #1a56db; }
        .md-body hr { border: none; border-top: 1px solid #ddd; margin: 12px 0; }

        @media (prefers-color-scheme: dark) {
          .md-body { color: #e0e0e0; }
          .md-body h2 { color: #7eb8ff; }
          .md-body blockquote { background: #1a1a2e; border-color: #7eb8ff; }
          .md-body code { background: #2a2a3a; }
          .md-body pre { background: #2a2a3a; }
          .md-body th { background: #1a1a2e; }
          .md-body td { border-color: #444; }
        }
      </style>
      <div class="md-body">${html}</div>
    `;
  }
}
customElements.define("markdown-render", MarkdownRender);
