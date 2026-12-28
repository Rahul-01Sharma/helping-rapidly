const fs = require('fs');

const swaggerPath = 'swagger.json';
const swagger = JSON.parse(fs.readFileSync(swaggerPath, 'utf8'));

const schemas = swagger.components.schemas;
let output = '';

const mapType = (prop) => {
  if (prop.$ref) {
    return prop.$ref.split('/').pop();
  }
  if (prop.type === 'string') return 'string';
  if (prop.type === 'integer' || prop.type === 'number') return 'number';
  if (prop.type === 'boolean') return 'boolean';
  if (prop.type === 'array') {
    if (prop.items) {
      return `${mapType(prop.items)}[]`;
    }
    return 'any[]';
  }
  return 'any';
};

for (const [schemaName, schema] of Object.entries(schemas)) {
  if (schema.enum) {
    const enumValues = schema.enum.map(val => typeof val === 'string' ? `'${val}'` : val).join(' | ');
    output += `export type ${schemaName} = ${enumValues};\n\n`;
    continue;
  }

  output += `export interface ${schemaName} {\n`;
  if (schema.properties) {
    for (const [propName, propDetails] of Object.entries(schema.properties)) {
      const isNullable = propDetails.nullable ? '?' : '';
      const type = mapType(propDetails);
      output += `  ${propName}${isNullable}: ${type};\n`;
    }
  }
  output += `}\n\n`;
}

fs.writeFileSync('src/app/models/swagger-models.ts', output);
console.log('Models generated at src/app/models/swagger-models.ts');
