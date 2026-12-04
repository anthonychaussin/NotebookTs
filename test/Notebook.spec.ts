import { describe, it, expect } from 'vitest';
import {CodeCell, Notebook, RawCell} from '../src';

describe('Notebook', () => {
	it('devrait parser un notebook avec des cellules markdown et code', () => {
		const fakeJson = {
			cells: [
				{
					cell_type: 'markdown',
					source: ['# Hello\n', 'Ceci est du markdown'],
					metadata: {},
				},
				{
					cell_type: 'code',
					execution_count: 1,
					source: ['print("Hello")'],
					outputs: [],
					metadata: {},
				},
			],
			metadata: {
				language_info: { name: 'python', version: '3.11', codemirror_mode: 'python' },
			},
			nbformat: 4,
			nbformat_minor: 5,
		};

		const notebook = new Notebook(fakeJson as any);

		expect(notebook.cells.length).toBe(2);

		expect(notebook.cells[0].cell_type).toBe('markdown');
		expect(notebook.cells[0].getStringSource()).toContain('# Hello');

		expect(notebook.cells[1].cell_type).toBe('code');
		expect((notebook.cells[1] as CodeCell).execution_count).toBe(1);
	});

	it('devrait rendre une cellule raw et corriger le parent bootstrap', () => {
		const notebook = new Notebook({
			cells: [
				{
					cell_type: 'raw',
					source: ['<raw content>'],
					metadata: { collapsed: true },
				},
			],
			metadata: {},
			nbformat: 4,
			nbformat_minor: 5,
		} as any);

		expect(notebook.cells[0]).toBeInstanceOf(RawCell);

		const html = notebook.render('bootstrap');
		expect(html).toContain('data-bs-parent="#parent-cell-0"');
		expect(html).not.toContain('#patent-');
		expect(html).toContain('&lt;raw content&gt;');
	});

	it('ne devrait pas planter si metadata est absente sur une code cell', () => {
		const notebook = new Notebook({
			cells: [
				{
					cell_type: 'code',
					source: ['x = 1'],
					outputs: [],
				},
			],
			metadata: {},
			nbformat: 4,
			nbformat_minor: 5,
		} as any);

		expect(() => notebook.render()).not.toThrow();
		expect(notebook.render()).toContain('In');
	});
});
