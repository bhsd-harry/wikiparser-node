import {mixin, isIsolated} from '../util/debug.js';
import {mixins} from '../util/constants.js';
import type {Token} from '../internal.js';

const needNewLine = (s: string): string => s.endsWith('\n') ? '' : '\n';

/**
 * 只能位于行首的类
 * @param self 是否允许同类节点相邻
 */
export const sol = (self?: boolean) => <T extends AstConstructor>(constructor: T): T => {
	abstract class SolToken extends constructor {
		#prependNewLine(out?: StringFrame[7]): string {
			const {previousVisibleSibling, parentNode, type} = this as unknown as Token;
			if (previousVisibleSibling) {
				if (self && previousVisibleSibling.type === type) {
					return '';
				} else if (out) {
					for (let i = out.length - 1; i >= 0; i--) {
						const item = out[i]!;
						if (typeof item === 'string') {
							if (item) {
								return needNewLine(item);
							}
						} else if (item[0] === previousVisibleSibling) {
							return needNewLine(item[1]);
						}
					}
				}
				return needNewLine(previousVisibleSibling.toString());
			}
			return parentNode?.type === 'root'
				|| type === 'list' && parentNode?.is('list-range')
				|| parentNode?.type === 'ext-inner' && isIsolated(parentNode.name)
				? ''
				: '\n';
		}

		override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
			const frame = super.pushToString(stack, skip)!;
			frame[5] = (s): string => this.#prependNewLine(stack.at(-1)?.[7]) + s;
			return frame;
		}

		override getAttribute<S extends string>(key: S): TokenAttribute<S> {
			return key === 'padding'
				? this.#prependNewLine().length + super.getAttribute('padding') as TokenAttribute<S>
				: super.getAttribute(key);
		}

		override text(depth?: number): string {
			return this.#prependNewLine() + super.text(depth);
		}
	}
	mixin(SolToken, constructor);
	return SolToken;
};

mixins['sol'] = __filename;
