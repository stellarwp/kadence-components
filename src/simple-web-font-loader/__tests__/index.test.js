/**
 * Tests that `WebfontLoader` asks the css2 endpoint for a font in the form css2 accepts.
 *
 * Its callers join the variant onto the family (`Manrope:600`, `Alex Brush:regular`), which is
 * webfontloader's syntax. Passed through unchanged, css2 answers 400 for any variant, and encoding
 * a `+` that stands in for a space asks for a family with a literal plus in its name.
 */
import { render } from '@testing-library/react';
import SimpleWebfontLoader from '../index';

// `withSelect` needs a registered store; the loader only reads the preview device off it.
jest.mock('@wordpress/data', () => ({
	withSelect: () => (WrappedComponent) => (props) => <WrappedComponent {...props} getPreviewDevice="Desktop" />,
}));

/**
 * The stylesheet hrefs the loader appended to the document head.
 *
 * @return {string[]} The hrefs, in append order.
 */
function loadedHrefs() {
	return Array.from(document.head.querySelectorAll('link[rel="stylesheet"]')).map((link) => link.href);
}

/**
 * Render the loader the way a block does: blocks build `config` inline, so every editor re-render
 * hands the loader a new object, and that update is the pass that appends the stylesheets.
 *
 * @param {string[]} families The `config.google.families` a block passes.
 *
 * @return {Object} The render result.
 */
function renderAsBlock(families) {
	const result = render(<SimpleWebfontLoader config={{ google: { families } }} />);

	result.rerender(<SimpleWebfontLoader config={{ google: { families } }} />);

	return result;
}

afterEach(() => {
	document.head.querySelectorAll('link[rel="stylesheet"]').forEach((link) => link.remove());
});

describe('WebfontLoader', () => {
	it('requests a numeric variant as a wght axis', () => {
		renderAsBlock(['Manrope:600']);

		expect(loadedHrefs()).toEqual(['https://fonts.googleapis.com/css2?family=Manrope:wght@600&display=swap']);
	});

	it('requests a multi-word family with its spaces as plus signs', () => {
		renderAsBlock(['Alex Brush:regular']);

		expect(loadedHrefs()).toEqual([
			'https://fonts.googleapis.com/css2?family=Alex+Brush:wght@400&display=swap',
		]);
	});

	it('requests a multi-word family that names no variant', () => {
		renderAsBlock(['Alex Brush']);

		expect(loadedHrefs()).toEqual([
			'https://fonts.googleapis.com/css2?family=Alex+Brush:wght@400&display=swap',
		]);
	});

	it('requests an italic variant on the ital and wght axes', () => {
		renderAsBlock(['Lato:700italic']);

		expect(loadedHrefs()).toEqual([
			'https://fonts.googleapis.com/css2?family=Lato:ital,wght@1,700&display=swap',
		]);
	});

	// `regular` and `400` name the same cut, so asking for both must not load it twice.
	it('loads one stylesheet for two spellings of the same cut', () => {
		renderAsBlock(['Inter:regular', 'Inter:400']);

		expect(loadedHrefs()).toHaveLength(1);
	});

	// Blocks build their config with a blank family when no font is set, e.g. Info Box's number.
	it('loads nothing for a blank family', () => {
		renderAsBlock([' ']);

		expect(loadedHrefs()).toEqual([]);
	});

	it('removes its stylesheets on unmount', () => {
		const { unmount } = renderAsBlock(['Manrope:600']);

		unmount();

		expect(loadedHrefs()).toEqual([]);
	});
});
