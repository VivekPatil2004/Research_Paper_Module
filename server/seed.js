const { query } = require('./db');

const seedDatabase = async () => {
  try {
    console.log('Dropping existing tables...');
    await query(`
      DROP TABLE IF EXISTS hatching_data;
      DROP TABLE IF EXISTS tower_locations;
      DROP TABLE IF EXISTS bird_population;
      DROP TABLE IF EXISTS radiation_data;
    `);

    console.log('Creating tables...');
    
    // table: radiation_data 
    await query(`
      CREATE TABLE radiation_data (
        id SERIAL PRIMARY KEY,
        location VARCHAR(100),
        country VARCHAR(50),
        frequency_mhz INT,
        signal_strength DECIMAL,
        year INT
      );
    `);

    // table: bird_population
    await query(`
      CREATE TABLE bird_population (
        id SERIAL PRIMARY KEY,
        species VARCHAR(100),
        location VARCHAR(100),
        country VARCHAR(50),
        population_count INT,
        year INT
      );
    `);

    // table: tower_locations
    await query(`
      CREATE TABLE tower_locations (
        id SERIAL PRIMARY KEY,
        lat DECIMAL(10, 6),
        lng DECIMAL(10, 6),
        country VARCHAR(50),
        frequency_type VARCHAR(50),
        tower_height INT
      );
    `);

    // table: hatching_data
    await query(`
      CREATE TABLE hatching_data (
        id SERIAL PRIMARY KEY,
        species VARCHAR(100),
        near_tower BOOLEAN,
        hatching_success_rate DECIMAL,
        year INT
      );
    `);

    console.log('Inserting radiation_data...');
    const radiationValues = [];
    const countries = ['Belgium', 'India', 'Spain'];
    for(let i=0; i<30; i++) {
        const country = countries[i % 3];
        const location = `Region ${i}`;
        const freq = i % 2 === 0 ? 900 : 1800;
        const signal = (Math.random() * 5 + 0.1).toFixed(2);
        const year = 2015 + (i % 10);
        radiationValues.push(`('${location}', '${country}', ${freq}, ${signal}, ${year})`);
    }
    await query(`INSERT INTO radiation_data (location, country, frequency_mhz, signal_strength, year) VALUES ${radiationValues.join(',')}`);

    console.log('Inserting bird_population...');
    const popValues = [];
    const speciesList = ['House Sparrow', 'White Stork', 'European Robin', 'Golden Eagle', 'Pigeon'];
    for(let i=0; i<40; i++) {
        const species = speciesList[i % speciesList.length];
        const country = countries[i % 3];
        const location = `Region ${i}`;
        const popCount = Math.floor(Math.random() * 5000 + 100);
        const year = 2015 + (i % 10);
        popValues.push(`('${species}', '${location}', '${country}', ${popCount}, ${year})`);
    }
    await query(`INSERT INTO bird_population (species, location, country, population_count, year) VALUES ${popValues.join(',')}`);

    console.log('Inserting tower_locations...');
    const towerValues = [];
    for(let i=0; i<25; i++) {
        const lat = (Math.random() * 40 + 10).toFixed(6); // random lat
        const lng = (Math.random() * 40 - 10).toFixed(6); // random lng
        const country = countries[i % 3];
        const freqType = i % 2 === 0 ? 'GSM 900' : 'GSM 1800';
        const height = Math.floor(Math.random() * 30 + 15);
        towerValues.push(`(${lat}, ${lng}, '${country}', '${freqType}', ${height})`);
    }
    // Hardcode some specific points for the map view (Belgium, India, Spain approximations)
    towerValues.push(`(50.8503, 4.3517, 'Belgium', 'GSM 900', 30)`);
    towerValues.push(`(28.6139, 77.2090, 'India', 'GSM 1800', 40)`);
    towerValues.push(`(40.4168, -3.7038, 'Spain', '5G', 25)`);

    await query(`INSERT INTO tower_locations (lat, lng, country, frequency_type, tower_height) VALUES ${towerValues.join(',')}`);

    console.log('Inserting hatching_data...');
    const hatchValues = [];
    for(let i=0; i<30; i++) {
        const species = speciesList[i % 2]; // focus on sparrows/storks
        const nearTower = i % 2 === 0;
        // 22-37% drop near towers
        const baseHatch = Math.random() * 20 + 70; // 70-90% unexposed
        const hatchRate = nearTower ? baseHatch - (Math.random() * 15 + 22) : baseHatch; 
        const year = 2015 + (i % 10);
        hatchValues.push(`('${species}', ${nearTower}, ${hatchRate.toFixed(2)}, ${year})`);
    }
    await query(`INSERT INTO hatching_data (species, near_tower, hatching_success_rate, year) VALUES ${hatchValues.join(',')}`);

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding database:', err);
    process.exit(1);
  }
};

seedDatabase();
