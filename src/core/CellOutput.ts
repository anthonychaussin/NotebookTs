import katex from 'katex';
import {uiClass} from './Cell';
import {highlightCode} from './highlight';
import {UILibrary} from './Notebook';
import Convert from 'ansi-to-html';

function asJoinedText(value?: string[] | string): string {
	if (value == null) {
		return '';
	}
	return typeof value === 'string' ? value : value.join('');
}

function asTextList(value?: string[] | string): string[] {
	if (value == null) {
		return [];
	}
	return typeof value === 'string' ? [value] : value;
}

export abstract class CellOutput {
	public output_type!: 'execute_result' | 'stream' | 'display_data' | 'error' | 'pyout' | 'pyerr';

	public abstract render(ui: UILibrary, language?: string): string;

	public getLatexRender(ui: UILibrary, latex: string[]): string {
		return `<pre class="output-result ${uiClass(ui, 'out-result')}">${katex.renderToString(latex.join('')
		                                                                                                       .trim()
		                                                                                                       .replace(/(?<=(?:begin|end){)([a-z]+)/gm, 'aligned'), {
			                                                                                                  throwOnError: false,
			                                                                                                  displayMode: true,
			                                                                                                  trust: false
		                                                                                                  })}</pre>`;
	}

	public getHtmlRender(html: string): string {
		return `<iframe sandbox="allow-same-origin" style="width:100%;border:none;height:150px" srcdoc="${html.replace(/"/g, '&quot;')}"></iframe>`;
	}

	public getImgRender(extension: string, base64: string): string {
		return `<img src="data:image/${extension};base64,${base64.trim()}" alt="Notebook output image" loading="lazy">`;
	}
}

export class CellOutputStream extends CellOutput {
	public output_type!: 'stream';
	public name!: 'stdout' | 'stderr';
	public text!: string[] | string;
	public metadata?: CellOutputMetadata;

	constructor(c: any) {
		super();
		Object.assign(this, c);
	}

	public render(ui: UILibrary, _language?: string): string {
		const streamClass = this.name === 'stderr' ? 'output-stream stderr' : 'output-stream';
		return `<pre class="${streamClass} ${uiClass(ui, 'out-stream')}">${highlightCode(asJoinedText(this.text), 'bash')}</pre>`;
	}
}

export class CellOutputError extends CellOutput {
	public output_type!: 'error';
	public ename!: string;
	public evalue!: string;
	public traceback!: string[];
	public metadata?: CellOutputMetadata;
	private convert = new Convert({newline: true});

	constructor(c: any) {
		super();
		Object.assign(this, c);
	}

	public render(ui: UILibrary, _language?: string): string {
		const traceback = this.traceback
			?.map(line => this.convert.toHtml(line))
			?.join('<br>') ?? '';

		return `<pre class="output-error ${uiClass(ui, 'out-error')}">${this.ename}: ${this.evalue}</pre>
						<pre class="output-error traceback ${uiClass(ui, 'out-error')}">${traceback}</pre>`;
	}
}

export class CellOutputData extends CellOutput {
	public output_type!: 'display_data';
	public data?: {
		'text/plain'?: string[]|string;
		'text/html'?: string[]|string;
		'image/png'?: string[]|string;
		'image/jpeg'?: string[]|string;
		'application/json'?: [{json: string}],
	};
	public png?: string;
	public jpeg?: string;
	public latex?: string[];
	public metadata?: CellOutputMetadata;

	constructor(c: any) {
		super();
		Object.assign(this, c);
	}

	public render(ui: UILibrary, _language?: string): string {
		if (this.png) {
			return this.getImgRender('png', this.png);
		}
		if (this.jpeg) {
			return this.getImgRender('jpeg', this.jpeg);
		}
		if (this.latex) {
			return this.getLatexRender(ui, this.latex);
		}

		const display_data = this.data ?? {};
		let disp_result = '';

		if (display_data['text/html']) {
			disp_result += this.getHtmlRender(asJoinedText(display_data['text/html']));
		}

		if (display_data['image/png']) {
			disp_result += asTextList(display_data['image/png'])
				.map(d => this.getImgRender('png', d))
				.join('');
		}

		if (display_data['image/jpeg']) {
			disp_result += asTextList(display_data['image/jpeg'])
				.map(d => this.getImgRender('jpeg', d))
				.join('');
		}

		if (display_data['text/plain'] && !disp_result) {
			disp_result = `<pre class="output-result ${uiClass(ui, 'out-result')}">${highlightCode(asJoinedText(display_data['text/plain']), 'plaintext')}</pre>`;
		}

		return disp_result;
	}
}

export class CellOutputExecResult extends CellOutput {
	public output_type!: 'execute_result';
	public execution_count?: number;
	public data?: {
		'text/plain'?: string[]|string;
		'text/html'?: string[]|string;
		'image/png'?: string[]|string;
		'image/jpeg'?: string[]|string;
		'application/json'?: [{json: string}],
	};
	public metadata?: CellOutputMetadata;

	constructor(c: any) {
		super();
		Object.assign(this, c);
	}

	public render(ui: UILibrary, _language?: string): string {
		const execute_result = this.data ?? {};
		let exe_result = '';

		if (execute_result['text/html']) {
			exe_result = this.getHtmlRender(asJoinedText(execute_result['text/html']));
		} else if (execute_result['text/plain']) {
			exe_result = `<pre class="output-result ${uiClass(ui, 'out-result')}">${highlightCode(asJoinedText(execute_result['text/plain']), 'plaintext')}</pre>`;
		}

		if (execute_result['image/png']) {
			exe_result += asTextList(execute_result['image/png'])
				.map(d => this.getImgRender('png', d))
				.join('');
		}

		if (execute_result['image/jpeg']) {
			exe_result += asTextList(execute_result['image/jpeg'])
				.map(d => this.getImgRender('jpeg', d))
				.join('');
		}

		return exe_result;
	}
}

export class CellPyOutputExecResult extends CellOutput {
	public output_type!: 'pyout';
	public execution_count?: number;
	public prompt_number?: number;
	public text: string [] = [];
	public png?: string;
	public html?: string[];
	public svg?: string[];
	public jpeg?: string;
	public latex?: string[];
	public metadata?: CellOutputMetadata;

	constructor(c: any) {
		super();
		Object.assign(this, c);
		if (this.prompt_number) {
			this.execution_count = this.prompt_number;
		}
	}

	public render(ui: UILibrary, _language?: string): string {
		switch (true) {
			case !!this.png:
				return this.getImgRender('png', this.png!);
			case !!this.jpeg:
				return this.getImgRender('jpeg', this.jpeg!);
			case !!this.html:
				return this.getHtmlRender(this.html!.join(''));
			case !!this.svg:
				return this.svg!.join('');
			case !!this.latex:
				return this.getLatexRender(ui, this.latex!);
			default:
				return `<pre class="output-result ${uiClass(ui, 'out-result')}">${highlightCode(this.text.join(''), 'python')}</pre>`;
		}
	}
}


export class CellPyOutputExecError extends CellOutput {
	public output_type!: 'pyerr';
	public execution_count?: number;
	public prompt_number?: number;
	public traceback: string [] = [];
	public ename?: string;
	public evalue?: string;
	public metadata?: CellOutputMetadata;

	constructor(c: any) {
		super();
		Object.assign(this, c);
		if (this.prompt_number) {
			this.execution_count = this.prompt_number;
		}
	}

	public render(ui: UILibrary, _language?: string): string {
		return `<h3 class="output-error ${uiClass(ui, 'out-error')}">${this.ename ?? 'Error'}</h3>
						<pre class="output-error traceback ${uiClass(ui, 'out-result')}">${highlightCode(this.traceback.join('\n'), 'python')}</pre>`;
	}
}

export interface CellOutputMetadata {
	isolated?: boolean;
	'text/plain'?: Record<string, any>;
	'text/html'?: Record<string, any>;
	'image/png'?: {
		width?: number;
		height?: number;
	};
	'application/json'?: Record<string, any>;
}
