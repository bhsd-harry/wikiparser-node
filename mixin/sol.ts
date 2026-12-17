import {mixin, isIsolated} from '../util/debug.js';
import {mixins} from '../util/constants.js';
import type {Token} from '../internal.js';

/**
 * 只能位于行首的类
 * @param self 是否允许同类节点相邻
 */
export const sol = (self?: boolean) => <T extends AstConstructor>(constructor: T): T => {
	abstract class SolToken extends constructor {
		#prependNewLine(): string {
			const {previousVisibleSibling, parentNode, type} = this as unknown as Token;
			if (previousVisibleSibling) {
				return self && previousVisibleSibling.type === type
					|| previousVisibleSibling.toString().endsWith('\n')
					? ''
					: '\n';
			}
			return parentNode?.type === 'root'
				|| type === 'list' && parentNode?.is('list-range')
				|| parentNode?.type === 'ext-inner' && isIsolated(parentNode.name)
				? ''
				: '\n';
		}

		override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
			const frame = super.pushToString(stack, skip)!;
			frame[3] = this.#prependNewLine() + frame[3];
			return frame;
		}

		override getAttribute<S extends string>(key: S): TokenAttribute<S> {
			return key === 'padding'
				? this.#prependNewLine().length + super.getAttribute('padding') as TokenAttribute<S>
				: super.getAttribute(key);
		}

		override text(): string {
			return this.#prependNewLine() + super.text();
		}
	}
	mixin(SolToken, constructor);
	return SolToken;
};

mixins['sol'] = __filename;
