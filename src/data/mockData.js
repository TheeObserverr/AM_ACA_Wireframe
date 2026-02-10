

export const LINES = [
  { id: 'ewl', name: 'EWL', color: '#009645', code: 'EW' },
  { id: 'nsl', name: 'NSL', color: '#d42e12', code: 'NS' },
  { id: 'nel', name: 'NEL', color: '#8f4199', code: 'NE' },
  { id: 'ccl', name: 'CCL', color: '#fa9e0d', code: 'CC' },
  { id: 'dtl', name: 'DTL', color: '#005ec4', code: 'DT' },
  { id: 'tel', name: 'TEL', color: '#9d5b25', code: 'TE' },
  { id: 'jrl', name: 'JRL', color: '#0099aa', code: 'JR' },
  { id: 'crl', name: 'CRL', color: '#97c616', code: 'CR' },
  { id: 'bplrt', name: 'BPLRT', color: '#748477', code: 'BP' },
  { id: 'splrt', name: 'SPLRT', color: '#748477', code: 'SP' },
]

export const SYSTEMS = [
  { id: 'fire_safety', name: 'Fire Safety', subs: ['Extinguishers', 'Alarms', 'Sprinklers'] },
  { id: 'hvac', name: 'HVAC', subs: ['Chillers', 'AHU', 'Cooling Towers'] },
  { id: 'security', name: 'Security', subs: ['CCTV', 'Perimeter', 'Motion'] },
  { id: 'lifts', name: 'Lifts', subs: ['Passenger', 'Service', 'Escalators'] },
  { id: 'electrical', name: 'Electrical', subs: ['Switchgear', 'Transformers', 'Cabling'] },
  { id: 'access_control', name: 'Access Control', subs: ['Gates', 'Readers', 'Validating'] },
  { id: 'comms', name: 'Comms', subs: ['Radio', 'PA System', 'Fiber'] },
  { id: 'track', name: 'Track', subs: ['Rails', 'Sleepers', 'Ballast'] },
]

export const STATUS_COLORS = {
  RED: '#FF4D4F',
  AMBER: '#FAAD14',
  GREEN: '#52C41A'
}

// Generate Mock Assets
const generateAssets = () => {
  const assets = []
  let idCounter = 1

  LINES.forEach(line => {
    SYSTEMS.forEach(system => {
      // 10-25 assets per system per line (Increased Volume)
      const count = Math.floor(Math.random() * 16) + 10 
      
      for (let i = 0; i < count; i++) {
        const commissionedYear = 2000 + Math.floor(Math.random() * 20)
        const age = 2026 - commissionedYear
        
        // Constrained Useful Life
        const usefulLifeOptions = [10, 15, 20, 25, 30, 99]
        const usefulLife = usefulLifeOptions[Math.floor(Math.random() * usefulLifeOptions.length)]

        // Generate Baseline: Float 1 to 5
        let baseline = (Math.random() * 4 + 1).toFixed(2)
        
        // Generate Actual Score with Realistic Distribution (Restored Logic)
        const rand = Math.random()
        let actual
        
        if (rand < 0.75) {
            // Case A: 75% match Baseline (+/- 0.5) - Normal
            let offset = (Math.random() * 1.0) - 0.5 
            actual = Math.max(0.1, Math.min(10, parseFloat(baseline) + offset)).toFixed(2)
        } else if (rand < 0.85) {
            // Case B: 10% High Actual (Bad), Low Baseline (Good) -> Unexpected Degradation
            // Baseline 1-5 is already true, but let's regenerate for specific scenario
            baseline = (Math.random() * 2 + 1).toFixed(2) // 1-3 (Low end of 1-5)
            actual = (Math.random() * 2.5 + 7.0).toFixed(2) // 7-9.5 (High Actual)
        } else if (rand < 0.90) {
            // Case C: 5% High Actual (Bad), High Baseline (Bad) -> End of Life
            // "High Baseline" adjusted to upper end of 1-5 range
            baseline = (Math.random() * 1.5 + 3.5).toFixed(2) // 3.5 - 5.0
            actual = Math.max(0.1, Math.min(10, parseFloat(baseline) + ((Math.random() * 1) - 0.5) + 4)).toFixed(2) // Force fail
        } else {
             // Case D: 10% Low Actual (Good), High Baseline (Bad) -> Performing better than expected
             // "High Baseline" adjusted to upper end of 1-5 range
            baseline = (Math.random() * 1.5 + 3.5).toFixed(2) // 3.5 - 5.0
            // Generate very low actual score (0.5 - 2.5) indicating excellent condition
            actual = (Math.random() * 2.0 + 1).toFixed(2) 
        }

        const baseVal = Number(baseline)
        const actualVal = Number(actual)
        
        // --- Calculate Component Scores based on Target Actual ---
        // Formula: ACA = 0.35*FCA + 0.35*PCA + 0.30*RRA
        // We have 'actual' (target ACA). We'll generate FCA and PCA close to it, then solve for RRA.
        
        const targetACA = actualVal
        
        // Generate FCA and PCA within +/- 1.0 of target, clamped 1-10
        let fca = targetACA + (Math.random() * 2 - 1)
        fca = Math.max(1, Math.min(10, fca))
        
        let pca = targetACA + (Math.random() * 2 - 1)
        pca = Math.max(1, Math.min(10, pca))
        
        // Solve for RRA: 0.30 * RRA = ACA - 0.35*FCA - 0.35*PCA
        // RRA = (ACA - 0.35*(FCA+PCA)) / 0.30
        let rra = (targetACA - 0.35 * (fca + pca)) / 0.30
        
        // Clamp RRA and re-calculate final ACA from clamped values
        rra = Math.max(1, Math.min(10, rra))
        
        // Recalculate Final ACA from components (Weighted Sum)
        const finalACA = (0.35 * fca) + (0.35 * pca) + (0.30 * rra)
        
        // Format strings
        const fcaStr = fca.toFixed(1)
        const pcaStr = pca.toFixed(1)
        const rraStr = rra.toFixed(1)
        const acaStr = finalACA.toFixed(2)
        
        // Deviation Calculation
        // Deviation = (Actual - Baseline) / Baseline * 100
        // User logic: Critical > 25%, Warning 0-25%, On Track <= 0%
        // And "Actual Score > Base line score = Fail"
        
        const finalActualVal = Number(acaStr)
        const deviationPct = ((finalActualVal - baseVal) / baseVal) * 100
        
        let status = 'On Track'
        if (deviationPct > 25) status = 'Severe Overdue' // Critical
        else if (deviationPct > 0) status = 'Minor Overdue' // Warning
        else status = 'On Track' // <= 0%
        
        // Pass/Fail Logic
        // Actual > Baseline = Fail
        const passFail = finalActualVal > baseVal ? 'Fail' : 'Pass'

        const subSystem = system.subs[Math.floor(Math.random() * system.subs.length)]

        assets.push({
          id: `ASSET-${String(idCounter).padStart(3, '0')}`,
          name: `${system.name} Unit ${i + 1}`,
          lineId: line.id,
          systemId: system.id,
          subSystem: subSystem,
          commissionDate: `1/1/${commissionedYear}`,
          age: age,
          usefulLife: usefulLife,
          acaScore: finalActualVal,
          baseline: baseVal,
          status: status,
          passFail: passFail,
          reviewStatus: (status === 'Severe Overdue' || status === 'Minor Overdue') 
            ? (Math.random() > 0.5 ? 'Pending' : 'Complete') 
            : null,
          criticality: Math.random() > 0.7 ? 'High' : 'Normal',
          fcaScore: fcaStr,
          pcaScore: pcaStr,
          rraScore: rraStr,
          fcaBaseline: Math.floor(Math.random() * 3) + 3,
          pcaBaseline: Math.floor(Math.random() * 3) + 3,
          rraBaseline: Math.floor(Math.random() * 3) + 3,
          auditInterval: Math.random() > 0.5 ? 3 : 5
        })
        idCounter++
      }
    })
  })
  return assets
}

export const MOCK_ASSETS = generateAssets()


export const MOCK_WORK_ORDERS = [
    {
        id: 'WO-2026022',
        assetName: 'Extinguishers Unit 11',
        location: 'Chinatown',
        line: 'NEL',
        system: 'Fire Safety',
        subSystem: 'Extinguishers',
        frequency: '30 Days',
        lastMaint: '3/26/2024',
        status: 'Severe Overdue',
        overdue: '2120.0',
        remarks: 'Cannot complete work due to lack of manpower',
        description: 'Monthly pressure check and seal inspection'
    },
    {
        id: 'WO-2026011',
        assetName: 'Tanks Unit 3',
        location: 'City Hall',
        line: 'EWL',
        system: 'Plumbing',
        subSystem: 'Tanks',
        frequency: '30 Days',
        lastMaint: '5/1/2024',
        status: 'Severe Overdue',
        overdue: '2000.0',
        remarks: 'Pending spares from supplier',
        description: 'Leakage detection and valve tightening'
    },
    {
        id: 'WO-2026025',
        assetName: 'Passenger Unit 4',
        location: 'Clementi',
        line: 'EWL',
        system: 'Lifts',
        subSystem: 'Passenger',
        frequency: '30 Days',
        lastMaint: '5/13/2024',
        status: 'Severe Overdue',
        overdue: '1960.0',
        remarks: 'Issue escalated to vendor',
        description: 'Door sensor alignment and motor test'
    },
    {
        id: 'WO-2026024',
        assetName: 'Tanks Unit 14',
        location: 'City Hall',
        line: 'EWL',
        system: 'Plumbing',
        subSystem: 'Tanks',
        frequency: '30 Days',
        lastMaint: '8/10/2024',
        status: 'Severe Overdue',
        overdue: '1663.3',
        remarks: '',
        description: 'Water quality testing and filter clean'
    },
    {
        id: 'WO-2026088',
        assetName: 'Escalator Unit 2',
        location: 'Bugis',
        line: 'EWL',
        system: 'Escalators',
        subSystem: 'Escalators',
        frequency: '90 Days',
        lastMaint: '1/10/2025',
        status: 'Minor Overdue',
        overdue: '15.5',
        remarks: 'Access granted only after midnight',
        description: 'Quarterly safety brake inspection'
    },
    {
        id: 'WO-2026099',
        assetName: 'Lighting Unit 5',
        location: 'Lavender',
        line: 'EWL',
        system: 'Electrical',
        subSystem: 'Lighting',
        frequency: '30 Days',
        lastMaint: '1/20/2026',
        status: 'On Track',
        overdue: '-5.0',
        remarks: 'Routine check completed',
        description: 'Ballast replacement and lux check'
    },
    {
        id: 'WO-2026101',
        assetName: 'Chillers Unit 1',
        location: 'Dhoby Ghaut',
        line: 'NEL',
        system: 'HVAC',
        subSystem: 'Chillers',
        frequency: '90 Days',
        lastMaint: '11/15/2025',
        status: 'On Track',
        overdue: '-2.5',
        remarks: 'Awaiting site clearance',
        description: 'Compressor oil analysis'
    },
    {
        id: 'WO-2026102',
        assetName: 'AHU Unit 4',
        location: 'Paya Lebar',
        line: 'EW',
        system: 'HVAC',
        subSystem: 'AHU',
        frequency: '30 Days',
        lastMaint: '12/20/2025',
        status: 'Minor Overdue',
        overdue: '12.4',
        remarks: 'Partially completed, pending filter replacement',
        description: 'Belt tensioning and coil cleaning'
    },
    {
        id: 'WO-2026103',
        assetName: 'CCTV Camera 12',
        location: 'Jurong East',
        line: 'EWL',
        system: 'Security',
        subSystem: 'CCTV',
        frequency: '180 Days',
        lastMaint: '6/10/2025',
        status: 'Severe Overdue',
        overdue: '45.2',
        remarks: '',
        description: 'Lens focusing and housing cleanup'
    },
    {
        id: 'WO-2026104',
        assetName: 'Switchgear Panel 3',
        location: 'Tampines',
        line: 'EWL',
        system: 'Electrical',
        subSystem: 'Switchgear',
        frequency: '1 Year',
        lastMaint: '1/10/2025',
        status: 'On Track',
        overdue: '-10.0',
        remarks: 'Routine inspection',
        description: 'Annual thermographic scanning'
    },
    {
        id: 'WO-2026105',
        assetName: 'Gate 4 Reader',
        location: 'HarbourFront',
        line: 'NEL',
        system: 'Access Control',
        subSystem: 'Readers',
        frequency: '60 Days',
        lastMaint: '11/01/2025',
        status: 'Minor Overdue',
        overdue: '22.1',
        remarks: 'Software update required',
        description: 'Firmware update and card read test'
    },
    {
        id: 'WO-2026106',
        assetName: 'PA Speaker A2',
        location: 'Serangoon',
        line: 'NEL',
        system: 'Comms',
        subSystem: 'PA System',
        frequency: '30 Days',
        lastMaint: '12/15/2025',
        status: 'Notice',
        overdue: '5.2',
        remarks: 'Routine',
        description: 'Audio clarity test and volume calibration'
    },
    {
        id: 'WO-2026107',
        assetName: 'Rail Segment E1',
        location: 'Clementi',
        line: 'EWL',
        system: 'Track',
        subSystem: 'Rails',
        frequency: '15 Days',
        lastMaint: '1/05/2026',
        status: 'Severe Overdue',
        overdue: '33.3',
        remarks: 'Emergency track access scheduled',
        description: 'Ultrasonic rail flaw detection'
    },
    {
        id: 'WO-2026108',
        assetName: 'Alarms Unit 2',
        location: 'Bugis',
        line: 'EWL',
        system: 'Fire Safety',
        subSystem: 'Alarms',
        frequency: '30 Days',
        lastMaint: '12/28/2025',
        status: 'Notice',
        overdue: '2.5',
        remarks: 'Routine',
        description: 'Sounder test and panel check'
    },
    {
        id: 'WO-2026109',
        assetName: 'Transformers T1',
        location: 'Pasir Ris',
        line: 'EWL',
        system: 'Electrical',
        subSystem: 'Transformers',
        frequency: '180 Days',
        lastMaint: '7/20/2025',
        status: 'Minor Overdue',
        overdue: '10.5',
        remarks: 'Maintenance rescheduled',
        description: 'Oil sampling and bushings inspection'
    },
    {
        id: 'WO-2026110',
        assetName: 'Validating Machine 3',
        location: 'Boon Lay',
        line: 'EWL',
        system: 'Access Control',
        subSystem: 'Validating',
        frequency: '30 Days',
        lastMaint: '1/02/2026',
        status: 'On Track',
        overdue: '-1.0',
        remarks: 'Inspection passed',
        description: 'Coin/card mechanism cleaning'
    }
].map(wo => {
    // Lookup asset ID
    const sampleAssset = MOCK_ASSETS.find(a => a.name === wo.assetName)
    return {
        ...wo,
        assetId: sampleAssset ? sampleAssset.id : 'ASSET-999'
    }
})

export const getAssetsByLine = (lineId) => MOCK_ASSETS.filter(a => a.lineId === lineId)
export const getAssetById = (id) => MOCK_ASSETS.find(a => a.id === id)
