import { Component } from '@wordpress/element';
import PropTypes from 'prop-types';
import { withSelect } from '@wordpress/data';
import { compose } from '@wordpress/compose';
import { fontRequests } from '../simple-webfont-loader/font-request';

const statuses = {
	inactive: 'inactive',
	active: 'active',
	loading: 'loading',
};

const noop = () => {};

class SimpleWebfontLoader extends Component {
	constructor() {
		super(...arguments);
		this.state = {
			status: undefined,
			mounted: false,
			loadedFonts: new Set(),
		};
		this.linkElements = new Map();
	}

	/**
	 * Append a stylesheet for each font the config names that is not loaded yet.
	 *
	 * @since 1.1.2
	 * @since 1.2.1 Builds each address with `fontRequests()`, so css2 gets the `wght`/`ital,wght` axes
	 *              and multi-word families it accepts instead of answering 400.
	 *
	 * @return {void}
	 */
	loadFonts() {
		if (this.state.mounted) {
			fontRequests({ config: this.props.config }).forEach(({ key, url }) => {
				if (!this.state.loadedFonts.has(key)) {
					// Set loading status
					this.setState({ status: statuses.loading });

					// Create and append link element
					const link = document.createElement('link');
					link.rel = 'stylesheet';
					link.href = url;

					// Add load event listener
					link.onload = () => {
						this.setState((prevState) => ({
							status: statuses.active,
							loadedFonts: new Set([...prevState.loadedFonts, key]),
						}));
					};

					link.onerror = () => {
						this.setState({ status: statuses.inactive });
					};

					const context = frames['editor-canvas']?.document || document;
					context.head.appendChild(link);

					// Store reference for cleanup
					this.linkElements.set(key, link);
				}
			});
		}
	}

	componentDidMount() {
		this.setState({ mounted: true, device: this.props.getPreviewDevice });
		this.loadFonts();
	}

	componentDidUpdate(prevProps, prevState) {
		const { onStatus, config, getPreviewDevice } = this.props;

		if (prevState.status !== this.state.status) {
			onStatus(this.state.status);
		}

		if (this.state.device !== getPreviewDevice) {
			// Clear loaded fonts on device change
			this.state.loadedFonts.clear();
			this.setState({ device: getPreviewDevice });
			this.loadFonts();
		} else if (prevProps.config !== config) {
			this.loadFonts();
		}
	}

	componentWillUnmount() {
		this.setState({ mounted: false });

		// Clean up link elements
		this.linkElements.forEach((link) => {
			if (link && link.parentNode) {
				link.parentNode.removeChild(link);
			}
		});
		this.linkElements.clear();
	}

	render() {
		const { children } = this.props;
		return children || null;
	}
}

SimpleWebfontLoader.propTypes = {
	config: PropTypes.object.isRequired,
	children: PropTypes.element,
	onStatus: PropTypes.func.isRequired,
};

SimpleWebfontLoader.defaultProps = {
	onStatus: noop,
};

export default compose([
	withSelect((select) => {
		return {
			getPreviewDevice: select('kadenceblocks/data').getPreviewDeviceType(),
		};
	}),
])(SimpleWebfontLoader);
