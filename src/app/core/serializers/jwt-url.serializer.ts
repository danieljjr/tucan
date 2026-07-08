import { DefaultUrlSerializer, UrlSerializer, UrlTree } from '@angular/router';

export class JwtUrlSerializer implements UrlSerializer {
  private inner = new DefaultUrlSerializer();

  parse(url: string): UrlTree {
    const match = url.match(/^(\/newPassword\/)([^?#]+)(.*)?$/);
    if (match) {
      const [, prefix, token, rest = ''] = match;
      // Encode dots so Angular doesn't treat them as file extensions
      return this.inner.parse(prefix + token.replace(/\./g, '%2E') + rest);
    }
    return this.inner.parse(url);
  }

  serialize(tree: UrlTree): string {
    return this.inner.serialize(tree).replace(/%2E/gi, '.');
  }
}
