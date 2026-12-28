const fs = require('fs');

const swaggerPath = 'swagger.json';
const swagger = JSON.parse(fs.readFileSync(swaggerPath, 'utf8'));

const tags = new Set();
for (const path of Object.keys(swagger.paths)) {
  const methods = swagger.paths[path];
  for (const method of Object.keys(methods)) {
    const operation = methods[method];
    if (operation.tags) {
      operation.tags.forEach(t => tags.add(t));
    }
  }
}

const excludedTags = ['Service', 'ServiceCategory', 'SubCategory', 'ServiceType', 'Dashboard', 'Analytics'];

const toKebabCase = (str) => str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

for (const tag of tags) {
  if (excludedTags.includes(tag)) continue;
  
  const kebabTag = toKebabCase(tag);
  const serviceName = `${tag}Service`;
  
  const content = `import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app.config';

@Injectable({ providedIn: 'root' })
export class ${serviceName} {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);

  getAll(
    pageSize: number = 10,
    pageNumber: number = 1,
    payload: any = {}
  ): Observable<any> {
    const data = { pageSize, pageNumber, ...payload };
    return this.http.post<any>(
      \`\${this.config.apiBaseUrl}/${tag}/get-all\`,
      data
    );
  }

  create(request: any): Observable<any> {
    return this.http.post<any>(
      \`\${this.config.apiBaseUrl}/${tag}/create\`,
      request
    );
  }

  update(id: string, request: any): Observable<any> {
    return this.http.put<any>(
      \`\${this.config.apiBaseUrl}/${tag}/update/\${id}\`,
      request
    );
  }

  delete(id: string): Observable<any> {
    return this.http.delete<any>(
      \`\${this.config.apiBaseUrl}/${tag}/delete/\${id}\`
    );
  }

  getById(id: string): Observable<any> {
    return this.http.get<any>(
      \`\${this.config.apiBaseUrl}/${tag}/getbyid/\${id}\`
    );
  }
}
`;

  fs.writeFileSync(`src/app/services/${kebabTag}.service.ts`, content);
  console.log(`Created service: src/app/services/${kebabTag}.service.ts`);
}

console.log("Service generation complete.");
