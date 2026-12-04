import { describe, it, expect } from 'vitest';
import {CellOutputError, CellOutputExecResult, CellOutputStream} from '../src';

describe('CellOutput', () => {
	it('devrait afficher un output de type stream', () => {
		const output = {
			output_type: 'stream',
			name: 'stdout',
			text: ['Hello world\n'],
		};

		const element = new CellOutputStream(output).render('none');

		expect(element).toContain('Hello');
		expect(element).toContain('world');
		expect(element).toMatch(/<pre[\s\S]*?>[\s\S]*?<\/pre>/);
	});

	it('devrait afficher un execute_result simple', () => {
		const output = {
			output_type: 'execute_result',
			data: {
				'text/plain': ['42'],
			},
			metadata: {},
			execution_count: 1,
		};

		const element = new CellOutputExecResult(output).render('none');

		expect(element).toContain('42');
		expect(element).toMatch(/<pre[\s\S]*?>[\s\S]*?<\/pre>/);
	});

	it('devrait rendre une erreur sans iframe pour le traceback', () => {
		const element = new CellOutputError({
			output_type: 'error',
			ename: 'ValueError',
			evalue: 'boom',
			traceback: ['\u001b[0;31mValueError\u001b[0m: boom'],
		}).render('none');

		expect(element).toContain('ValueError: boom');
		expect(element).toContain('traceback');
		expect(element).not.toContain('<iframe');
	});

	it('devrait accepter text/plain sous forme de string', () => {
		const element = new CellOutputExecResult({
			output_type: 'execute_result',
			data: {
				'text/plain': 'ok',
			},
		}).render('none');

		expect(element).toContain('ok');
	});
});
