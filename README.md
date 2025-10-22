# Radiology Image Viewer System

A comprehensive multi-modal medical image viewer with asynchronous processing capabilities, multi-user isolation, and real-time status tracking.

## 🚀 Features

### Multi-Modal Image Support
- **2D DICOM (.dcm)** - Medical imaging standard with metadata extraction
- **2D PNG/JPG** - Standard image formats with zoom, pan, and rotate controls
- **3D NIfTI (.nii/.nii.gz)** - 3D volume visualization with slice navigation

### Multi-User Isolation
- User-specific data isolation using `X-User-ID` header
- Separate upload directories and job queues per user
- Session-based image storage
- Automatic user ID generation and management

### Asynchronous Processing
- Background job processing with status tracking
- Multiple processing task types:
  - Gaussian blur with configurable kernel size
  - Image resizing with target dimensions
  - Medical mask generation
- Real-time progress updates via polling

### Modern UI/UX
- Responsive design with Tailwind CSS
- **Multi-window viewing** - Open images in separate windows for comparison
- Interactive image manipulation tools
- Real-time job status monitoring

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js       │    │   FastAPI      │    │   File System   │
│   Frontend      │◄──►│   Backend      │◄──►│   Storage       │
│                 │    │                 │    │                 │
│ • Image Viewer  │    │ • Job API       │    │ • User Files    │
│ • File Upload   │    │ • File Upload   │    │ • Job Data      │
│ • Job Manager   │    │ • Async Tasks   │    │ • Task Results  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Current Implementation
- **Storage**: In-memory storage with file persistence
- **File Storage**: Local file system (`uploads/` directory)
- **Data Persistence**: JSON files in `backend/data/` directory

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Python 3.8+
- Docker & Docker Compose (optional)
- No database required (uses file system storage)

### Local Development Setup

#### Option 1: Docker Compose (Recommended)
```bash
# Clone the repository
git clone <repository-url>
cd radiology-image-viewer

# Start all services
docker-compose up -d

# Access the application
# Frontend: http://localhost:3001
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

#### Option 2: Manual Setup
```bash
# Install all dependencies
npm run install:all

# Start both frontend and backend
npm run dev
```

Or start them separately:
```bash
# Backend only
npm run dev:backend

# Frontend only  
npm run dev:frontend
```

### API Documentation
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 📈 Scaling for 10× More Users

### Horizontal Scaling Strategy
1. **Load Balancing**: Use Nginx or HAProxy to distribute requests across multiple backend instances
2. **File Storage**: 
   - Migrate to cloud storage (AWS S3, Google Cloud Storage)
   - Implement CDN for image delivery
3. **Background Processing**:
   - Use Celery with Redis/RabbitMQ for distributed task processing
   - Implement worker auto-scaling based on queue depth
4. **Caching**: 
   - Redis for API response caching
   - CDN for static image assets
5. **Data Persistence**: 
   - Migrate from file storage to database for large-scale metadata
   - Implement proper job queue management

### Infrastructure Recommendations
- **Container Orchestration**: Kubernetes for auto-scaling
- **Monitoring**: Prometheus + Grafana for metrics
- **Logging**: ELK Stack (Elasticsearch, Logstash, Kibana)
- **Security**: JWT authentication, rate limiting, CORS policies

## 🔍 Testing & Monitoring in Production

### Testing Strategy
```bash
# Unit Tests
cd backend && python -m pytest tests/

# Integration Tests
npm run test:integration

# Load Testing
npm run test:load
```

### Monitoring Setup
1. **Health Checks**: `/health` endpoint for service monitoring
2. **Metrics Collection**: 
   - Job processing times
   - User activity patterns
   - System resource usage
3. **Alerting**: Set up alerts for:
   - High error rates
   - Long processing times
   - Storage capacity issues
4. **Logging**: Structured logging with correlation IDs

### Production Deployment
```bash
# Production build
docker-compose -f docker-compose.prod.yml up -d

# Environment variables
export NODE_ENV=production
export PYTHON_ENV=production
export REDIS_URL=redis://...
```

## 🛠️ Technology Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **React Dropzone** - File upload handling
- **React Hot Toast** - User notifications

### Backend
- **FastAPI** - High-performance Python web framework
- **File System** - Local storage for user data and job tracking
- **JSON Storage** - Persistent data storage in JSON files
- **Pydantic** - Data validation and serialization
- **Pillow** - Image processing
- **OpenCV** - Computer vision operations
- **Pydicom** - DICOM file handling
- **Nibabel** - NIfTI file processing

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- MongoDB (or use Docker)
- Redis (optional, for caching)

### Development Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd radiology-image-viewer
   ```

2. **Install all dependencies**
   ```bash
   npm run install:all
   ```

3. **Start both frontend and backend**
   ```bash
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

5. **Multi-User Data Isolation**
   - Each user automatically gets a unique ID
   - Users can only see their own uploaded images and jobs
   - Data is securely isolated between users

### Docker Setup

1. **Using Docker Compose (Recommended)**
   ```bash
   docker-compose up -d
   ```

2. **Access services**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:8000
   - API Docs: http://localhost:8000/docs

## 📸 Demo Screenshots

### Main Dashboard
![Main Dashboard](docs/screenshots/main-dashboard.png)
*Main application interface showing image viewer and job processing tabs*

### Multi Window
![Multi Windows](docs/screenshots/main-dashboard-multi.png)
*Multi-window layout showing synchronized viewers for comparison and analysis*


### Processing Jobs
![Processing Jobs](docs/screenshots/processing-jobs.png)
*Processing Jobs interface showing task management and real-time status tracking*

## 📖 API Documentation

### Authentication
All API requests require the `X-User-ID` header for multi-user isolation:
```bash
curl -H "X-User-ID: user123" http://localhost:8000/jobs
```

### Endpoints

#### Jobs
- `POST /jobs` - Create a new processing job
- `GET /jobs/{job_id}` - Get job status and details
- `GET /tasks/{task_id}` - Get individual task status

#### File Upload
- `POST /upload` - Upload image files

#### Health Check
- `GET /health` - Service health status

### Example Job Creation
```json
{
  "tasks": [
    {
      "type": "gaussian_blur",
      "parameters": { "kernel_size": 15 }
    },
    {
      "type": "resize", 
      "parameters": { "target_size": [512, 512] }
    },
    {
      "type": "mask_generation",
      "parameters": { "mask_type": "tumor" }
    }
  ]
}
```

## 🔧 Configuration

### Environment Variables

#### Backend
```bash
# No database required - uses file system storage
# Optional: Redis for caching (future enhancement)
REDIS_URL=redis://localhost:6379
```

#### Frontend
```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 📁 Project Structure

```
radiology-image-viewer/
├── frontend/                     # Next.js frontend
│   ├── app/                      # Next.js app directory
│   │   ├── components/           # React components
│   │   │   ├── ImageViewer.tsx   # Main image viewer
│   │   │   ├── DicomViewer.tsx   # DICOM-specific viewer
│   │   │   ├── NiftiViewer.tsx   # 3D NIfTI viewer
│   │   │   ├── PngViewer.tsx     # 2D image viewer
│   │   │   ├── FileUpload.tsx    # File upload component
│   │   │   └── JobManager.tsx     # Job management
│   │   ├── contexts/             # React contexts
│   │   ├── lib/                  # Utilities and API client
│   │   └── types/                # TypeScript definitions
│   ├── package.json              # Frontend dependencies
│   ├── next.config.js            # Next.js configuration
│   ├── tailwind.config.js        # Tailwind CSS configuration
│   └── Dockerfile                # Frontend Dockerfile
├── backend/                      # FastAPI backend
│   ├── main.py                   # Main application
│   ├── models.py                 # Data models
│   ├── database.py               # Database connection
│   ├── auth.py                   # Authentication
│   ├── worker.py                 # Background processing
│   ├── requirements.txt          # Python dependencies
│   └── Dockerfile               # Backend Dockerfile
├── uploads/                      # User upload directories
├── scripts/                      # Setup and utility scripts
├── docker-compose.yml            # Docker services
├── package.json                  # Root package.json (monorepo)
└── README.md                     # Project documentation
```

## 🧪 Testing

### Backend Testing
```bash
cd backend
python -m pytest tests/
```

### Frontend Testing
```bash
npm test
```

### Integration Testing
```bash
# Start services
docker-compose up -d

# Run integration tests
npm run test:integration
```

## 🚀 Deployment

### Production Docker
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Environment Variables for Production
```bash
# Backend
# No database required - uses file system storage
REDIS_URL=redis://prod-redis:6379

# Frontend  
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation at `/docs`
- Review the component documentation

## 🔮 Future Enhancements

- [ ] **Database Integration** - Migrate from file storage to PostgreSQL/MongoDB for better scalability
- [ ] **WebSocket real-time updates** - Replace polling with real-time WebSocket connections
- [ ] **Advanced DICOM tools** - Window/level adjustments, measurements, annotations
- [ ] **3D volume rendering** - Enhanced 3D visualization with Three.js
- [ ] **Machine learning integration** - AI-powered image analysis and segmentation
- [ ] **Cloud storage integration** - AWS S3, Azure Blob Storage support
- [ ] **Advanced authentication** - JWT, OAuth, role-based access control
- [ ] **Multi-tenant architecture** - Enterprise-grade user management
- [ ] **Performance monitoring** - Real-time metrics, alerting, and analytics
